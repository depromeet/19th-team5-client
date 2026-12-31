import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

test.use({ demoRoomIds: '19,30,31' });

test('로비 캐릭터 조회 실패 시 팝업을 유지하고 실패한 요청만 다시 보낸다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let members = 0;
  let bookings = 0;
  let resume: (() => void) | undefined;
  const retry = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/api/v1/members/me', (route) => {
    members++;
    return route.fallback();
  });
  await page.route('**/api/v1/reservations', async (route) => {
    // 미들웨어에 캐시가 남지 않도록 첫 조회에서 권한 오류를 반환하고, 로비 조회는 일시 실패시킨다.
    bookings++;
    if (bookings === 1) return route.fulfill({ status: 403, json: {} });
    if (bookings === 2) return route.fulfill({ status: 503, json: {} });
    await retry;
    return route.fallback();
  });
  await page.goto('/lobby');
  const dialog = page.getByRole('dialog', {
    name: '캐릭터를 불러오지 못했어요',
  });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(dialog.getByRole('button')).toHaveCount(1);
  const before = members;
  const button = dialog.getByRole('button', { name: '다시 시도' });
  try {
    await button.click();
    await expect(button).toBeDisabled();
  } finally {
    resume?.();
  }
  await expect(dialog).toHaveCount(0);
  expect(bookings).toBe(3);
  expect(members).toBe(before);
});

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
  await expect(
    page.getByRole('button', { name: '대기실 입장' }),
  ).toBeDisabled();
  await expect(page.getByText('대기실 이동까지')).toBeVisible();
  await expect(page.locator('time[datetime^="PT"]')).not.toHaveText('00:00');
  const close = page.getByRole('button', { name: '예약된 면접 카드 닫기' });
  await close.click();
  await page.clock.fastForward(61000);
  const updated = page.getByRole('button', {
    name: '예약된 면접 펼치기 · 새 동작',
  });
  await expect(updated).toHaveText('');
  await updated.click();
  await expect(page.getByRole('button', { name: '대기실 입장' })).toBeEnabled();
  await expect(page.getByText('면접 시작까지')).toBeVisible();
  await close.click();
  await expect(clock).toHaveText('14:00');
  await clock.click();
  await page.getByRole('button', { name: '대기실 입장' }).click();
  await expect(page).toHaveURL(/interviews\/45\/waiting-room$/);
  expect(errors).toEqual([]);
});

test('면접관도 대기실이 열리기 전에는 일정만 확인할 수 있다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.clock.setFixedTime(new Date('2026-12-12T04:25:00Z'));
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 72,
            role: 'INTERVIEWER',
            status: 'RESERVED',
            waitingRoomOpensAt: '2026-12-12T05:00:00Z',
            room: {
              id: 45,
              title: '인성면접',
              startsAt: '2026-12-12T05:00:00Z',
              endsAt: '2026-12-12T05:50:00Z',
            },
          },
        ],
      },
    }),
  );
  await page.goto('/lobby');
  await page.getByRole('button', { name: '예약된 면접 펼치기' }).click();
  await expect(page.getByText('면접관으로 참여합니다')).toBeVisible();
  await expect(page.locator('time[datetime^="PT"]')).toHaveText('35:00');
  await expect(page.getByRole('button', { name: /질문/ })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '대기실 입장' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: '예약 상세보기' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
});
