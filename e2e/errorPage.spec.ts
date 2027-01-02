import { expect, test } from '@playwright/test';
import { mockRoomAccess } from './support/memberRoom.ts';

test('없는 주소와 잘못된 면접방 링크에는 홈으로 갈 수 있는 404를 표시한다', async ({
  page,
}) => {
  for (const path of [
    '/missing',
    '/interviews/abc/waiting-room',
    '/interviews/0/interview-room',
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole('heading', { name: '페이지를 찾을 수 없어요' }),
    ).toBeVisible();
    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: '홈으로 가기' }),
    ).toHaveAttribute('href', '/');
  }
});

test('화면 파일을 받지 못하면 개발 오류를 숨기고 같은 방에서 다시 연다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.route('**/interview-rooms/31/evaluations', (route) =>
    route.fulfill({
      json: {
        deadline: new Date(Date.now() + 300_000).toISOString(),
        interviewees: [
          {
            intervieweeId: 501,
            nickname: '수달',
            avatarId: 1,
            submitted: false,
          },
        ],
      },
    }),
  );
  const file = '**/pages/write-review/FeedbackPage.tsx*';
  await page.route(file, (route) =>
    route.fulfill({ status: 502, body: 'Bad Gateway' }),
  );
  await page.goto('/write-review?roomId=31');
  await expect(
    page.getByRole('heading', { name: '일시적인 오류가 발생했어요' }),
  ).toBeVisible();
  await expect(page.locator('body')).not.toContainText('FeedbackPage');
  await page.unroute(file);
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page).toHaveURL('/write-review?roomId=31');
  await expect(
    page.getByRole('region', { name: '수달', exact: true }),
  ).toBeVisible();
});

test('회원 조회 오류는 두 번 더 조회하고 재발급 요청을 반복하지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let calls = 0;
  let tokens = 0;
  page.on('request', (req) => {
    if (req.url().endsWith('/auth/reissue')) tokens++;
  });
  await page.route('**/api/v1/members/me', (route) =>
    ++calls <= 3 ? route.fulfill({ status: 502 }) : route.fallback(),
  );
  await page.goto('/my-page/schedule');
  await expect(
    page.getByRole('heading', { name: '로그인 상태를 확인하지 못했어요.' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(calls).toBe(3);
  expect(tokens).toBe(1);
  await expect(page).toHaveURL('/my-page/schedule');
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
});

test('세션 만료 후 로그인하면 열려고 했던 내부 주소로 돌아간다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.route(
    '**/auth/reissue',
    (route) =>
      route.fulfill({ status: 401, json: { code: 'REFRESH_TOKEN_INVALID' } }),
    { times: 1 },
  );
  await page.route('**/auth/login', (route) =>
    route.fulfill({ json: { accessToken: 'test' } }),
  );
  const target = '/my-page/schedule?from=login#calendar';
  await page.goto(target);
  await expect(
    page.getByRole('heading', { name: '다시 로그인해 주세요.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '로그인하러 가기' }).click();
  await page.locator('input[name=email]').fill('member@example.test');
  await page.locator('input[name=password]').fill('Example123');
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page).toHaveURL(target);
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
});
