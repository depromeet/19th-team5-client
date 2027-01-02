import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockLobby } from './support/lobby.ts';

test('Books a server room, shows the schedule, and cancels by reservation ID', async ({
  page,
}) => {
  const room = {
    id: 31,
    title: 'Contract room',
    startsAt: '2026-12-13T11:00:00Z',
    endsAt: '2026-12-13T11:30:00Z',
    status: 'OPEN',
    myReservationId: null,
    seats: {
      INTERVIEWER: { remaining: 1, total: 2 },
      INTERVIEWEE: { remaining: 1, total: 2 },
    },
  };
  const reservation = {
    id: 501,
    status: 'RESERVED',
    role: 'INTERVIEWEE',
    room,
    cancelableUntil: '2026-12-13T10:00:00Z',
    waitingRoomOpensAt: '2026-12-13T10:45:00Z',
  };
  let booked = false;
  let conflict = true;
  let posts = 0;
  let deletes = 0;
  const unexpected: string[] = [];
  page.on('pageerror', (e) => unexpected.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/409|503|WebGL/i.test(m.text()))
      unexpected.push(m.text());
  });
  await page.clock.setFixedTime(new Date('2026-12-13T00:00:00Z'));
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'sample' } });
    expect(req.headers().authorization).toBe('Bearer sample');
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: '회원',
          avatarId: 1,
          createdAt: '2026-12-01T00:00:00Z',
          ticketBalance: booked ? 1 : 2,
        },
      });
    if (path.endsWith('/interview-rooms'))
      return route.fulfill({
        json: { items: [{ ...room, myReservationId: booked ? 501 : null }] },
      });
    if (path.endsWith('/reservations') && req.method() === 'GET')
      return route.fulfill({ json: { items: booked ? [reservation] : [] } });
    if (path.endsWith('/reservations') && req.method() === 'POST') {
      posts++;
      expect(req.postDataJSON()).toEqual({ roomId: 31, role: 'INTERVIEWEE' });
      if (conflict) {
        conflict = false;
        return route.fulfill({
          status: 409,
          json: { code: 'PROFILE_INCOMPLETE' },
        });
      }
      booked = true;
      return route.fulfill({ status: 201, json: reservation });
    }
    if (path.endsWith('/reservations/501') && req.method() === 'DELETE') {
      booked = false;
      deletes++;
      return route.fulfill({ status: 204 });
    }
    if (path.endsWith('/auth/ws-ticket'))
      return route.fulfill({ json: { ticket: 'ticket', expiresIn: 30 } });
    unexpected.push(path);
    return route.abort();
  });
  // 로비가 따로 여는 공지·채팅 요청과 로비 WebSocket은 빈 응답으로 둔다.
  await mockLobby(page, { ticket: false });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('moing:session', 'test');
    localStorage.setItem('moing:lobby-tour:member@example.test', '1');
  });
  await page.goto('/reservations/rooms/31');
  await expect(page).toHaveURL('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  const book = page
    .getByRole('table')
    .getByRole('button', { name: '예약하기' });
  const confirm = page
    .getByRole('dialog')
    .last()
    .getByRole('button', { name: '예약하기', exact: true });
  await book.click();
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('마이페이지');
  await expect(
    page.getByRole('link', { name: '작성하러 가기' }),
  ).toHaveAttribute('href', '/my-page');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('alert')).toHaveCSS('position', 'fixed');
  await book.click();
  await confirm.click();
  await expect(page.getByRole('dialog').last()).toContainText(
    '면접 예약이 완료됐어요',
  );
  await page.getByRole('button', { name: '내 예약 보기' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
  await expect(page.getByRole('banner')).toContainText('1장');
  await page.goto('/lobby');
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await expect(
    page.getByRole('heading', { name: new RegExp(room.title) }),
  ).toBeVisible();
  await page.getByRole('button', { name: '예약 상세보기' }).click();
  await page.getByRole('button', { name: '예약 취소' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '취소하기' })
    .click();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('2장');
  reservation.role = 'INTERVIEWER';
  booked = true;
  await page.clock.setFixedTime(new Date('2026-12-13T09:59:00Z'));
  await page.goto('/reservations/rooms/31/preparation');
  await expect(
    page.getByText('사전 질문은 대기실 입장 후 작성할 수 있어요.'),
  ).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'));
  await page.goto('/reservations/mine');
  await expect(page).toHaveURL('/my-page/schedule');
  await expect(page.getByRole('link', { name: '면접 준비' })).toHaveCount(0);
  await page.clock.setFixedTime(new Date(reservation.waitingRoomOpensAt));
  const entry = page.getByRole('link', { name: '대기실 입장' });
  await expect(entry).toBeVisible();
  await expect(entry).toHaveAttribute('href', '/interviews/31/waiting-room');
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    ws.onMessage((raw) => {
      expect(JSON.parse(String(raw))).toMatchObject({
        type: 'room.join',
        payload: { interviewId: '31' },
      });
      ws.send(
        JSON.stringify({
          type: 'room.joined',
          payload: { participantId: 'me' },
        }),
      );
    });
  });
  await page.goto('/reservations/rooms/31/preparation');
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await expect(page.getByRole('status')).toHaveText('대기실에 입장했어요.');
  await expect(page.getByRole('textbox')).toHaveCount(0);
  expect({ posts, deletes, unexpected }).toEqual({
    posts: 2,
    deletes: 1,
    unexpected: [],
  });
});
