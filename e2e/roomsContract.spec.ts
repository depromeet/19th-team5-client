import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

test('Members filter rooms by Korean date and role and open the server room ID', async ({
  page,
}) => {
  const room = {
    id: 91,
    title: 'Contract room',
    status: 'OPEN',
    startsAt: '2026-12-12T11:00:00Z',
    endsAt: '2026-12-12T11:30:00Z',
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
    if (url.pathname.endsWith('/quota'))
      return route.fulfill({
        json: {
          used: 2,
          limit: 2,
          remaining: 0,
          resetsAt: '2026-12-13T15:00:00Z',
        },
      });
    if (url.pathname.endsWith('/interview-rooms')) {
      const found =
        url.searchParams.get('role') === 'INTERVIEWER' &&
        url.searchParams.get('date') === '2026-12-12';
      return route.fulfill({ json: { items: found ? [room] : [] } });
    }
    if (url.pathname.endsWith('/91'))
      return route.fulfill({ json: { ...room, status: 'LOCKED' } });
    if (url.pathname.endsWith('/92'))
      return route.fulfill({ status: 404, json: { code: 'NOT_FOUND' } });
    return route.abort();
  });
  await page.goto('/lobby');
  await expect(
    page
      .getByRole('link', { name: '로그인' })
      .or(page.getByRole('button', { name: '로그인' }))
      .first(),
  ).toBeVisible();
  expect(calls).toEqual([]);
  await page.evaluate(() => localStorage.setItem('moing:session', 'test'));
  await page.goto('/reservations');
  const date = page.getByLabel('면접 날짜 (한국 시간)');
  await expect(date).toHaveValue('2026-12-09');
  await page.getByRole('radio', { name: '면접관' }).press('Space');
  await date.fill('2026-12-12');
  await page.getByRole('link', { name: '방 살펴보기' }).click();
  await expect(page).toHaveURL('/reservations/rooms/91');
  await expect(page.getByText('예약 마감')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: room.title })).toBeVisible();
  await page.goto('/reservations/rooms/92');
  await expect(
    page.getByRole('heading', { name: '조회할 수 없는 면접방이에요' }),
  ).toBeVisible();
  await page.goto('/reservations/request');
  await expect(
    page.getByRole('heading', { name: '이번 주 0회 남음' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
