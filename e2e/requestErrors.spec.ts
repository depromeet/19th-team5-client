import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

test('한 서류를 못 읽으면 본문 전체를 교체하고 저장 실패 후에는 초안을 보존한다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let reads = 0,
    writes = 0;
  let content = '기존 내용';
  await page.route('**/members/me/**', (route) => {
    const request = route.request();
    if (!request.url().includes('cover-letters'))
      return route.fulfill({ json: { items: [] } });
    if (request.method() === 'GET') {
      if (++reads <= 3) return route.fulfill({ status: 502 });
      return route.fulfill({ json: { items: [{ id: 3, content }] } });
    }
    expect(request.url()).toMatch(/cover-letters\/3$/);
    if (++writes === 1) return route.fulfill({ status: 502 });
    content = request.postDataJSON().content;
    return route.fulfill({ json: { id: 3, content } });
  });
  await page.goto('/my-page');
  await expect(
    page.getByRole('heading', { name: '페이지를 불러오지 못했어요' }),
  ).toBeVisible();
  expect(reads).toBe(3);
  await expect(page.locator('header [aria-current]').first()).toHaveText(
    '마이페이지',
  );
  await expect(
    page.getByRole('navigation', { name: '마이페이지 메뉴' }),
  ).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '내 정보' })).toHaveCount(0);
  await expect(page.getByText('작성 전')).toHaveCount(0);
  await page.getByRole('button', { name: '다시 시도' }).click();
  const field = page.getByRole('textbox', { name: '자기소개서', exact: true });
  await expect(field).toHaveValue(content);
  await field.fill('작성한 내용');
  await page
    .locator('section')
    .filter({ has: field })
    .last()
    .getByRole('button', { name: '저장' })
    .click();
  const error = page.getByRole('dialog', {
    name: '자기소개서를 변경하지 못했어요',
  });
  await expect(error.getByRole('button', { name: '닫기' })).toBeVisible();
  expect(writes).toBe(1);
  await error.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByText('저장했어요.')).toBeVisible();
  await expect(field).toHaveValue('작성한 내용');
  expect(content).toBe('작성한 내용');
  expect(writes).toBe(2);
});

for (const [title, attempts] of [
  [
    '예약과 취소의 응답만 유실되면 다시 시도해도 같은 요청을 두 번 보내지 않는다',
    1,
  ],
  ['서버에 반영되지 않은 예약과 취소는 다시 시도할 때 한 번씩 더 전송한다', 2],
] as const) {
  test(title, async ({ page }) => {
    await mockRoomAccess(page);
    await page.clock.setFixedTime(new Date('2026-12-22T23:00:00Z'));
    const room = {
      id: 31,
      title: '인성면접 A룸',
      status: 'OPEN',
      startsAt: '2026-12-23T05:00:00Z',
      endsAt: '2026-12-23T05:50:00Z',
      seats: {
        INTERVIEWEE: { remaining: 1, total: 2 },
        INTERVIEWER: { remaining: 1, total: 2 },
      },
    };
    const saved = {
      id: 501,
      role: 'INTERVIEWEE',
      room,
      status: 'RESERVED',
      cancelableUntil: '2026-12-23T04:00:00Z',
      waitingRoomOpensAt: room.startsAt,
    };
    let posts = 0,
      deletes = 0;
    await page.route('**/interview-rooms?*', (route) =>
      route.fulfill({
        json: {
          items: [
            { ...room, myReservationId: posts === attempts ? 501 : null },
          ],
        },
      }),
    );
    await page.route('**/reservations', (route) => {
      if (route.request().method() === 'POST') {
        expect(route.request().postDataJSON()).toEqual({
          roomId: room.id,
          role: saved.role,
        });
        posts++;
        if (posts === 1) return route.fulfill({ status: 502 });
        return route.fulfill({ status: 201, json: saved });
      }
      return route.fulfill({
        json: {
          items: posts === attempts && deletes < attempts ? [saved] : [],
        },
      });
    });
    await page.route('**/reservations/501', (route) => {
      expect(route.request().method()).toBe('DELETE');
      deletes++;
      return route.fulfill({ status: deletes === 1 ? 502 : 204 });
    });
    await page.goto('/lobby/booking');
    await page.getByRole('button', { name: '역할 선택 완료' }).click();
    await page.getByRole('button', { name: '예약하기', exact: true }).click();
    await page
      .getByRole('dialog')
      .last()
      .getByRole('button', { name: '예약하기' })
      .click();
    const error = page.getByRole('dialog', {
      name: '예약을 완료하지 못했어요',
    });
    await expect(error).toContainText(
      '다시 시도하면 예약 내역을 먼저 확인해요.',
    );
    await expect(error.getByRole('button', { name: '닫기' })).toBeVisible();
    await error.getByRole('button', { name: '다시 시도' }).click();
    const receipt = page.getByRole('dialog', {
      name: '면접 예약이 완료됐어요',
    });
    await receipt.getByRole('button', { name: '내 예약 보기' }).click();
    expect(posts).toBe(attempts);
    await page.getByRole('button', { name: '예약 취소', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: '취소하기' })
      .click();
    await page
      .getByRole('dialog', { name: '예약을 취소하지 못했어요' })
      .getByRole('button', { name: '다시 시도' })
      .click();
    await expect(page.getByText('예약을 취소했어요.')).toBeVisible();
    expect(deletes).toBe(attempts);
  });
}

test('로그인 요청 실패는 닫아도 입력을 유지하고 수동으로만 다시 보낸다', async ({
  page,
}) => {
  let attempts = 0;
  await page.route('**/auth/login', (route) =>
    route.fulfill({ status: ++attempts === 3 ? 401 : 502 }),
  );
  await page.goto('/login');
  const email = page.getByRole('textbox', { name: '이메일' });
  await email.fill('member@example.test');
  await page.getByPlaceholder('비밀번호를 입력해 주세요').fill('Example123');
  const login = page.getByRole('main').getByRole('button', { name: '로그인' });
  await login.click();
  const error = page.getByRole('dialog', {
    name: '계정 정보를 처리하지 못했어요',
  });
  await error.getByRole('button', { name: '닫기' }).click();
  await expect(email).toHaveValue('member@example.test');
  expect(attempts).toBe(1);
  await login.click();
  await error.getByRole('button', { name: '다시 시도' }).click();
  await expect(
    page.getByText('이메일 또는 비밀번호를 확인해 주세요.'),
  ).toBeVisible();
  expect(attempts).toBe(3);
});

test('면접권 조회 실패와 잔액 부족을 구분하고 역할 선택을 유지한다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let active = false,
    restored = false;
  await page.route('**/members/me', (route) => {
    if (active && !restored) return route.fulfill({ status: 502 });
    active = true;
    return route.fulfill({
      json: {
        email: 'member@example.test',
        nickname: '회원',
        avatarId: 1,
        createdAt: '2026-12-01T00:00:00Z',
        ticketBalance: 0,
      },
    });
  });
  await page.goto('/lobby/booking');
  const confirm = page.getByRole('button', { name: '역할 선택 완료' });
  await confirm.click();
  const error = page.getByRole('dialog', {
    name: '면접권 정보를 불러오지 못했어요',
  });
  await error.getByRole('button', { name: '닫기' }).click();
  await expect(
    page.getByRole('button', { name: '면접자', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await confirm.click();
  restored = true;
  await error.getByRole('button', { name: '다시 시도' }).click();
  await expect(
    page.getByRole('button', { name: '면접관으로 참여하기' }),
  ).toBeVisible();
});
