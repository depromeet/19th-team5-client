import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

test.use({ demoRoomIds: '19,30,31' });

const upcomingInterview = {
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
};

test('로비 캐릭터 조회 실패 시 토스트를 유지하고 실패한 요청만 다시 보낸다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.setViewportSize({ width: 320, height: 640 });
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
  const toast = page.getByRole('alert');
  await expect(toast).toContainText('캐릭터를 불러오지 못했어요.');
  await expect(toast).toHaveCSS('position', 'fixed');
  await expect(toast).toBeInViewport({ ratio: 1 });
  const sceneNotice = page.getByText(/3D 로비를 표시할 수 없어요/);
  await expect(sceneNotice).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(toast.getByRole('button')).toHaveCount(1);
  const before = members;
  const button = toast.getByRole('button', { name: '다시 시도' });
  try {
    await button.click();
    await expect(button).toBeDisabled();
  } finally {
    resume?.();
  }
  await expect(toast).toHaveCount(0);
  await expect(sceneNotice).toBeVisible();
  expect(bookings).toBe(3);
  expect(members).toBe(before);
});

test('예약 갱신이 실패해도 기존 예약을 유지하고 토스트에서 다시 조회한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await page.clock.setFixedTime(new Date('2026-12-12T04:25:00Z'));
  let bookings = 0;
  await page.route('**/api/v1/reservations', (route) => {
    bookings++;
    if (bookings === 2) return route.fulfill({ status: 503, json: {} });
    if (bookings > 2) return route.fallback();
    return route.fulfill({ json: { items: [upcomingInterview] } });
  });
  await page.goto('/lobby');
  const toast = page.getByRole('alert');
  await expect(toast).toContainText(
    '회원 정보나 예약 내역을 확인할 수 없어요.',
  );
  await page.getByRole('button', { name: '예약된 면접 펼치기' }).click();
  await expect(page.getByText('면접관으로 참여합니다')).toBeVisible();
  await toast.getByRole('button', { name: '다시 시도' }).click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  expect(bookings).toBe(3);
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
    route.fulfill({ json: { items: [upcomingInterview] } }),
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
