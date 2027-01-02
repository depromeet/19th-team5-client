import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockLobby } from './support/lobby.ts';

test('Member booking links and old room URLs open the lobby role picker', async ({
  page,
}) => {
  const room = {
    id: 91,
    title: 'Contract room',
    status: 'OPEN',
    startsAt: '2026-12-09T11:00:00Z',
    endsAt: '2026-12-09T11:30:00Z',
    myReservationId: null,
    seats: {
      INTERVIEWEE: { total: 2, remaining: 2 },
      INTERVIEWER: { total: 3, remaining: 1 },
    },
  };
  const calls: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-08T16:00:00Z'));
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    if (url.pathname.endsWith('/reservations'))
      return route.fulfill({ json: { items: [] } });
    if (url.pathname.endsWith('/reissue'))
      return route.fulfill({
        json: { accessToken: 'test', expiresIn: 600, tokenType: 'Bearer' },
      });
    expect(route.request().headers().authorization).toBe('Bearer test');
    if (url.pathname.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: '수달',
          avatarId: 1,
          careerLevel: 'UNDER_1Y',
          createdAt: '2026-12-01T00:00:00Z',
        },
      });
    if (url.pathname.endsWith('/interview-rooms')) {
      expect(url.searchParams.get('role')).toBe('INTERVIEWER');
      expect(url.searchParams.get('date')).toBe('2026-12-09');
      return route.fulfill({ json: { items: [room] } });
    }
    errors.push(url.pathname);
    return route.abort();
  });
  // 로비가 따로 여는 공지·채팅 요청과 로비 WebSocket은 빈 응답으로 둔다.
  await mockLobby(page);
  await page.goto('/lobby');
  await expect(
    page
      .getByRole('link', { name: '로그인' })
      .or(page.getByRole('button', { name: '로그인' }))
      .first(),
  ).toBeVisible();
  expect(calls).toEqual([]);
  await page.evaluate(() => localStorage.setItem('moing:session', 'test'));
  const picker = page.getByRole('group', { name: '역할 선택' });
  for (const path of [
    '/reservations',
    '/reservations/request',
    '/reservations/rooms/91',
    '/reservations/rooms/92',
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL('/lobby/booking');
    await expect(picker).toBeVisible();
    await expect(page.getByText(/개설 요청/)).toHaveCount(0);
  }
  await page.reload();
  await expect(picker).toBeVisible();
  for (const path of ['/notifications', '/reservations/rooms/91/preparation']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByText(/개설 요청|요청한 면접방/)).toHaveCount(0);
    await page
      .getByRole('button', { name: '면접방 예약', exact: true })
      .click();
    await expect(page).toHaveURL('/lobby/booking');
    await expect(picker).toBeVisible();
  }
  await picker.getByRole('button', { name: '면접관', exact: true }).click();
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  await page.getByRole('button', { name: '확인', exact: true }).click();
  const table = page.getByRole('table', { name: '면접관 면접방' });
  await expect(table).toContainText(room.title);
  const seats = table.getByRole('cell', { name: '3자리 중 1자리 남음' });
  await expect(seats).toBeVisible();
  await expect(seats).toContainText('1 / 3');
  await expect(page.getByLabel('면접 날짜 (한국 시간)')).toHaveCount(0);
  await expect(page.getByText(/개설 요청|방 살펴보기/)).toHaveCount(0);
  await table.getByRole('button', { name: '예약하기' }).click();
  await expect(page.getByRole('dialog').last()).toContainText('면접관');
  expect(calls.filter((path) => path.includes('/room-requests'))).toEqual([]);
  expect(errors).toEqual([]);
});
