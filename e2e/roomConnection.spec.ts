import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

test('opens the reserved room, reconnects with a fresh ticket and leaves', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(String(r.status()));
  });
  let tickets = 0;
  const messages: string[] = [];
  const usedTickets: string[] = [];
  const now = Date.now();
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test' } });
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: '회원',
          avatarId: 1,
          ticketBalance: 1,
          createdAt: new Date(now).toISOString(),
        },
      });
    if (path.endsWith('/reservations'))
      return route.fulfill({
        json: {
          items: [
            {
              id: 501,
              role: 'INTERVIEWEE',
              status: 'RESERVED',
              waitingRoomOpensAt: new Date(now - 60000).toISOString(),
              room: {
                id: 31,
                title: '면접',
                // 자동 복귀 대상이 아닌 방에서 입장 도중 뒤로가기를 검증한다.
                scheduleType: 'ON_DEMAND',
                status: 'OPEN',
                startsAt: null,
                endsAt: null,
              },
            },
          ],
        },
      });
    expect(path).toBe('/api/v1/auth/ws-ticket');
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer test');
    return route.fulfill({
      json: { ticket: `ticket-${++tickets}`, expiresIn: 30 },
    });
  });
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    usedTickets.push(new URL(ws.url()).searchParams.get('ticket') ?? '');
    ws.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      messages.push(message.type);
      if (message.type !== 'room.join') return;
      expect(message.payload.interviewId).toBe('31');
      if (usedTickets.length === 1) ws.close({ code: 1013 });
      else if (usedTickets.length === 3) ws.close({ code: 4009 });
      else
        ws.send(
          JSON.stringify({
            type: 'room.joined',
            payload: { participantId: 'p1' },
          }),
        );
    });
  });
  await page.goto('/reservations/mine');
  await page.getByRole('link', { name: '대기실 입장' }).click();
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await expect(page.getByRole('status')).toHaveText('대기실에 입장했어요.');
  await expect(page.getByRole('link')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/my-page/schedule');
  await expect
    .poll(() => messages)
    .toEqual(['room.join', 'room.join', 'room.leave']);
  expect(usedTickets).toEqual(['ticket-1', 'ticket-2']);
  await page.getByRole('link', { name: '대기실 입장' }).click();
  await expect(page.getByRole('status')).toHaveText(
    '다른 탭에서 이 면접방에 접속했어요.',
  );
  await expect(page.getByRole('button', { name: '다시 연결' })).toHaveCount(0);
  expect(errors).toEqual([]);

  await page.route('**/api/v1/auth/ws-ticket', (route) =>
    route.fulfill({ status: 403, json: {} }),
  );
  const denied = page.waitForResponse(
    (response) =>
      response.url().endsWith('/auth/ws-ticket') && response.status() === 403,
  );
  await page.reload();
  await denied;
  await expect(page.getByRole('status')).toHaveText(
    '이 면접방에 입장할 권한이 없어요.',
  );
  await expect(page.getByRole('button', { name: '다시 연결' })).toHaveCount(0);
  expect(usedTickets).toHaveLength(3);
});

test('노쇼로 닫히면 다시 연결하지 않고 안내한다', async ({ page }) => {
  await mockRoomAccess(page);
  const tickets: string[] = [];
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    tickets.push(new URL(ws.url()).searchParams.get('ticket') ?? '');
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type === 'room.join')
        ws.close({ code: 4010, reason: 'NO_SHOW' });
    });
  });
  await page.goto('/interviews/31/interview-room');
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await expect(page.getByRole('status')).toHaveText(
    '입장 가능 시간이 지나 이 면접에 참여할 수 없어요.',
  );
  await expect(page.getByRole('button', { name: '다시 연결' })).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: '내 예약으로 나가기' }),
  ).toBeVisible();
  // 재연결 백오프(첫 대기 1초)가 지나도 새 연결을 맺지 않아야 한다.
  await page.waitForTimeout(1500);
  expect(tickets).toHaveLength(1);
});

test('대기실에 본인 정보가 오지 않으면 토스트에서 재시도하거나 내 예약으로 돌아간다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.clock.install();
  let joins = 0;
  const messages: string[] = [];
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      messages.push(type);
      if (type !== 'room.join') return;
      joins++;
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      send('room.joined', { participantId: 'self' });
      send('room.participants', { participants: [] });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/interviews/31/waiting-room');
  const toast = page.locator('p').filter({ has: page.getByRole('status') });
  for (const attempt of [1, 2]) {
    await expect.poll(() => joins).toBe(attempt);
    await expect(page.getByRole('status')).toHaveText('대기실에 입장했어요.');
    await page.clock.fastForward(9000);
    await expect(page.getByRole('link')).toHaveCount(0);
    await page.clock.fastForward(1000);
    await expect(page.getByRole('status')).toHaveText(
      '대기실에 연결할 수 없어요.',
    );
    await expect(toast).toHaveCSS('position', 'fixed');
    await expect(toast).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole('heading', { name: '면접 대기실' }),
    ).toHaveCount(0);
    if (attempt === 1)
      await toast.getByRole('button', { name: '다시 연결' }).click();
  }
  await toast.getByRole('link', { name: '내 예약으로 나가기' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
  expect(messages).not.toContain('room.leave');
});
