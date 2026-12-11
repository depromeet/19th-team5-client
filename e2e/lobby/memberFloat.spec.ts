import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

test.use({ demoRoomIds: '19,30,31' });

test('shows the next start time, acknowledges the changed action, and opens the waiting room', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.clock.install({ time: new Date('2026-12-12T04:44:00Z') });
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(String(res.status()));
  });
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({
      json: {
        items: [19, 45].map((id) => ({
          id,
          role: 'INTERVIEWEE',
          status: 'RESERVED',
          waitingRoomOpensAt: '2026-12-12T04:45:00Z',
          room: {
            id,
            title: '모의 면접',
            startsAt: '2026-12-12T05:00:00Z',
            endsAt: '2026-12-12T05:30:00Z',
          },
        })),
      },
    }),
  );
  await page.goto('/lobby');
  const clock = page.getByRole('button', {
    name: '예약된 면접 펼치기',
    exact: true,
  });
  await expect(clock).toHaveText('14:00');
  await clock.click();
  await expect(
    page.getByRole('button', { name: '예약 상세보기' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '대기실 입장' })).toHaveCount(
    0,
  );
  await expect(page.locator('time[datetime^="PT"]')).not.toHaveText('00:00');
  const close = page.getByRole('button', { name: '예약된 면접 카드 닫기' });
  await close.click();
  await page.clock.fastForward(61000);
  const updated = page.getByRole('button', {
    name: '예약된 면접 펼치기 · 새 동작',
  });
  await expect(updated).toHaveText('');
  await updated.click();
  await expect(page.getByRole('button', { name: '대기실 입장' })).toBeVisible();
  await close.click();
  await expect(clock).toHaveText('14:00');
  await clock.click();
  await page.getByRole('button', { name: '대기실 입장' }).click();
  await expect(page).toHaveURL(/interviews\/45\/waiting-room$/);
  expect(errors).toEqual([]);
});
