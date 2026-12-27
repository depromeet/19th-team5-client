import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

test('lists available seats for the chosen role in KST order until the cutoff', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.clock.install({ time: new Date('2026-12-23T03:59:00Z') });
  const room = {
    title: '인성면접',
    startsAt: '2026-12-23T05:00:00Z',
    endsAt: '2026-12-23T05:50:00Z',
    status: 'OPEN',
    myReservationId: null,
    seats: {
      INTERVIEWEE: { remaining: 1, total: 2 },
      INTERVIEWER: { remaining: 0, total: 2 },
    },
  };
  await page.route('**/api/v1/interview-rooms?*', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            ...room,
            id: 1,
            startsAt: '2026-12-23T07:00:00Z',
            endsAt: '2026-12-23T07:50:00Z',
          },
          { ...room, id: 2, status: 'LOCKED' },
          {
            ...room,
            id: 3,
            myReservationId: 21,
            startsAt: '2026-12-23T06:00:00Z',
            endsAt: '2026-12-23T06:50:00Z',
          },
          {
            ...room,
            id: 4,
            seats: { ...room.seats, INTERVIEWEE: { remaining: 0, total: 2 } },
          },
          { ...room, id: 5 },
        ],
      },
    }),
  );
  await page.goto('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  const times = page
    .getByRole('table', { name: '면접자 면접방' })
    .locator('time');
  await expect(times).toHaveText(['14:00', '14:00', '15:00', '16:00']);
  const full = page.getByRole('row').nth(1);
  await expect(
    full.getByRole('cell', { name: '2자리 중 0자리 남음' }),
  ).toContainText('2 / 2');
  await expect(full.getByRole('button', { name: '예약하기' })).toBeDisabled();
  await expect(
    page.getByRole('row').nth(2).getByRole('button', { name: '예약하기' }),
  ).toBeEnabled();
  await expect(page.getByRole('group', { name: '시간대' })).toHaveCount(0);
  await expect(page.getByLabel('면접 날짜 (한국 시간)')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '면접방 개설 요청하기' }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 1024, height: 500 });
  const list = page.getByRole('table').locator('..');
  await expect(list).toHaveAttribute('data-more', '');
  await list.evaluate((element) => (element.scrollTop = element.scrollHeight));
  await expect(list).not.toHaveAttribute('data-more', '');
  await page.clock.fastForward(61000);
  await expect(times).toHaveText(['15:00', '16:00']);
  await expect(
    page.getByRole('link', { name: '예약 상세보기' }),
  ).toHaveAttribute('href', '/my-page/schedule');
  await page.clock.fastForward(7200000);
  await expect(page.getByRole('columnheader')).toHaveCount(4);
  await expect(
    page.getByRole('heading', { name: '오늘 열린 면접방이 없어요' }),
  ).toBeVisible();
  await expect(times).toHaveCount(0);
});

test('opens the lobby role picker from both My Page booking actions', async ({
  page,
}) => {
  await mockRoomAccess(page);
  for (const role of ['button', 'link'] as const) {
    await page.goto('/my-page/schedule');
    await page.getByRole(role, { name: '면접방 예약', exact: true }).click();
    await expect(page).toHaveURL('/lobby/booking');
    await expect(page.getByRole('group', { name: '역할 선택' })).toBeVisible();
  }
});
