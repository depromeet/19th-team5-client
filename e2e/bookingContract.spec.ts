import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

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
    if (m.type() === 'error' && !/409|WebGL/i.test(m.text()))
      unexpected.push(m.text());
  });
  await page.clock.setFixedTime(new Date('2026-12-12T00:00:00Z'));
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
    if (path.endsWith('/interview-rooms/31'))
      return route.fulfill({
        json: { ...room, myReservationId: booked ? 501 : null },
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
    unexpected.push(path);
    return route.abort();
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('moing:session', 'test'));
  await page.goto('/reservations/rooms/31');
  const confirm = page
    .getByRole('dialog')
    .getByRole('button', { name: '예약하기', exact: true });
  await page.getByRole('button', { name: '면접자로 예약' }).click();
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('마이페이지');
  await page.getByRole('button', { name: '면접자로 예약' }).click();
  await confirm.click();
  await expect(page).toHaveURL('/reservations/mine');
  await expect(page.getByRole('banner')).toContainText('1장');
  await page.goto('/lobby');
  await expect(page.getByRole('heading', { name: room.title })).toBeVisible();
  await page.getByRole('link', { name: '내 예약 보기' }).click();
  await page.getByRole('button', { name: '예약 취소' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '취소하기' })
    .click();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('2장');
  expect({ posts, deletes, unexpected }).toEqual({
    posts: 2,
    deletes: 1,
    unexpected: [],
  });
});
