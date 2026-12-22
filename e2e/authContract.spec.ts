import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import {
  chooseAvatar,
  mockVerification,
  skipTutorial,
  submitSignup,
  verifyEmail,
} from './support/signup.ts';

test('Guest kiosk, server onboarding, token refresh and returning member login', async ({
  page,
}) => {
  const email = 'member@example.test';
  const password = 'Example123';
  const member = {
    email,
    nickname: null as string | null,
    avatarId: null as number | null,
    careerLevel: null as string | null,
    createdAt: '2026-12-01T00:00:00Z',
  };
  let token = '';
  let refreshCount = 0;
  const unexpected: string[] = [];
  const consoleMessages: string[] = [];
  page.on('pageerror', (error) => unexpected.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error')
      consoleMessages.push(message.text());
  });
  page.on('response', (response) => {
    if (
      response.status() >= 400 &&
      !(response.url().endsWith('/onboarding') && response.status() === 401)
    )
      unexpected.push(`${response.status()} ${response.url()}`);
  });
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/signup') || path.endsWith('/login')) {
      expect(req.postDataJSON()).toEqual(
        path.endsWith('/signup')
          ? {
              email,
              password,
              verificationToken: 'test-verification',
              privacyConsent: { agreed: true, version: 'v1' },
            }
          : { email, password },
      );
      token = 'initial';
      return route.fulfill({
        json: { accessToken: token, tokenType: 'Bearer', expiresIn: 600 },
      });
    }
    if (path.endsWith('/reissue')) {
      token = `renewed-${++refreshCount}`;
      return route.fulfill({
        json: { accessToken: token, tokenType: 'Bearer', expiresIn: 600 },
      });
    }
    expect(req.headers().authorization).toBe(`Bearer ${token}`);
    if (path.endsWith('/reservations'))
      return route.fulfill({ json: { items: [] } });
    if (path.endsWith('/interview-rooms'))
      return route.fulfill({ json: { items: [] } });
    if (path.endsWith('/onboarding')) {
      if (refreshCount === 0)
        return route.fulfill({ status: 401, json: { code: 'INVALID_TOKEN' } });
      expect(req.postDataJSON()).toEqual({
        nickname: '검증수달',
        avatarId: 1,
      });
      Object.assign(member, req.postDataJSON());
    } else expect(path).toBe('/api/v1/members/me');
    return route.fulfill({ json: member });
  });
  await mockVerification(page, email);
  await page.goto('/lobby');
  await page
    .getByRole('button', { name: 'Space 예약 키오스크 사용하기' })
    .press('Space');
  await page.getByRole('main').getByRole('link', { name: '회원가입' }).click();
  await submitSignup(page, email, password);
  await chooseAvatar(page);
  await page.getByRole('button', { name: '건너뛰기' }).click();
  const dialog = page.getByRole('dialog');
  const complete = dialog.getByRole('button', { name: '확인' });
  await expect(complete).toBeEnabled();
  await expect(dialog.getByRole('radio')).toHaveCount(0);
  await complete.click();
  await expect(page).toHaveURL('/signup/pass');
  expect(refreshCount).toBe(1);
  await page.reload();
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
  await skipTutorial(page);
  expect(refreshCount).toBe(2);
  await expect(page).toHaveURL('/lobby');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Space 예약 키오스크 사용하기' })
    .press('Space');
  await expect(page).toHaveURL('/lobby/booking');
  await page.getByRole('button', { name: '면접자', exact: true }).click();
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  await expect(
    page.getByRole('heading', { name: '오늘 열린 면접방이 없어요' }),
  ).toBeVisible();
  await page.goto('/');
  await expect(page).toHaveURL('/lobby');
  await page.evaluate(() => localStorage.removeItem('moing:session'));
  await page.goto('/login');
  await page.getByRole('textbox', { name: '이메일' }).fill(email);
  await page.getByPlaceholder('비밀번호를 입력해 주세요').fill(password);
  await page.getByRole('main').getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL('/lobby');
  expect(unexpected).toEqual([]);
  expect(
    consoleMessages.filter(
      (message) => !/401|WebGL|THREE\.|GPU stall|ReadPixels/i.test(message),
    ),
  ).toEqual([]);
});

test('Refresh contention preserves the session until the server rejects its credentials', async ({
  page,
}) => {
  let attempts = 0;
  await page.route('**/api/v1/auth/reissue', (route) => {
    attempts++;
    return attempts <= 2
      ? route.fulfill({ status: 409, json: { code: 'REFRESH_IN_PROGRESS' } })
      : route.fulfill({ status: 401, json: { code: 'REFRESH_TOKEN_INVALID' } });
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('moing:session', 'session-a'));
  await page.reload();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('moing:session'))).toBe(
    'session-a',
  );
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('moing:session')))
    .toBeNull();
  expect(attempts).toBe(3);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName('다시 로그인해 주세요.');
  await expect(dialog).toHaveAccessibleDescription(
    '로그인한 지 14일이 지났거나, 다른 기기에서 비밀번호가 바뀌었어요.',
  );
  await dialog.getByRole('button', { name: '확인' }).click();
  await expect(page).toHaveURL('/login');
  await expect(dialog).toHaveCount(0);
});

test('A held refresh lock times out and manual recovery works after release', async ({
  page,
  context,
}) => {
  await page.goto('/');
  const owner = await context.newPage();
  await owner.route('**/lock-owner', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<title>Lock owner</title>',
    }),
  );
  await owner.goto(new URL('/lock-owner', page.url()).href);
  await owner.evaluate(
    () =>
      new Promise<void>((granted) => {
        void navigator.locks.request('moing:refresh', () => {
          granted();
          return new Promise<void>(() => {});
        });
      }),
  );
  let calls = 0;
  await page.route('**/api/v1/auth/reissue', (route) => {
    calls++;
    return route.fulfill({
      status: 401,
      json: { code: 'REFRESH_TOKEN_INVALID' },
    });
  });
  await page.evaluate(() => localStorage.setItem('moing:session', 'locked'));
  await page.reload();
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible({
    timeout: 15000,
  });
  expect(calls).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('moing:session'))).toBe(
    'locked',
  );
  await owner.close();
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect.poll(() => calls).toBe(1);
});

for (const onboarded of [true, false]) {
  test(`My Page login routes a member with onboarding complete: ${onboarded}`, async ({
    page,
  }) => {
    const email = 'returning@example.test';
    await page.route('**/api/v1/auth/login', (route) =>
      route.fulfill({ json: { accessToken: 'test-access' } }),
    );
    await page.route('**/api/v1/members/me', (route) =>
      route.fulfill({
        json: {
          email,
          nickname: onboarded ? 'Member' : null,
          avatarId: onboarded ? 1 : null,
          createdAt: '2026-12-01T00:00:00Z',
        },
      }),
    );
    const target = '/my-page/schedule?view=upcoming#list';
    await page.goto(target);
    await expect(page).toHaveURL('/login');
    await page.getByRole('textbox', { name: '이메일' }).fill(email);
    await page.getByPlaceholder('비밀번호를 입력해 주세요').fill('Example123');
    await page
      .getByRole('main')
      .getByRole('button', { name: '로그인' })
      .click();
    await expect(page).toHaveURL(onboarded ? target : '/signup/avatar');
  });
}

test('비밀번호 재설정은 해당 용도의 인증 토큰과 새 비밀번호만 전송한다', async ({
  page,
}) => {
  const email = 'reset@example.test';
  await mockVerification(page, email, 'PASSWORD_RESET');
  let attempts = 0;
  await page.route('**/api/v1/auth/password-reset', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({
      verificationToken: 'test-verification',
      newPassword: 'Updated123',
    });
    return ++attempts === 1
      ? route.fulfill({
          status: 400,
          json: { code: 'VERIFICATION_TOKEN_INVALID' },
        })
      : route.fulfill({ status: 204 });
  });
  await page.goto('/forgot-password');
  await verifyEmail(page, email);
  await page.getByPlaceholder('8~64자, 영문과 숫자 포함').fill('Updated123');
  await page
    .getByPlaceholder('비밀번호를 다시 입력해 주세요')
    .fill('Updated123');
  const change = page.getByRole('button', { name: '비밀번호 바꾸기' });
  await change.click();
  await expect(page.getByRole('alert')).toContainText('다시 인증');
  await expect(change).toBeDisabled();
  await verifyEmail(page, email);
  await change.click();
  await expect(page).toHaveURL('/login');
  expect(attempts).toBe(2);
});

test('발송 제한 응답과 유효기간 만료를 반영한다', async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route('**/api/v1/auth/email-verifications', (route) => {
    if (++requests === 1)
      return route.fulfill({
        status: 429,
        headers: { 'Retry-After': '12' },
        json: { code: 'EMAIL_CODE_COOLDOWN' },
      });
    return route.fulfill({
      status: 429,
      json: { code: 'EMAIL_CODE_DAILY_LIMIT' },
    });
  });
  await page.route('**/api/v1/auth/email-verifications/confirm', (route) =>
    route.fulfill({ status: 400, json: { code: 'EMAIL_CODE_EXPIRED' } }),
  );
  await page.goto('/forgot-password');
  await page
    .getByRole('textbox', { name: '이메일' })
    .fill('tester@example.test');
  await page.getByRole('button', { name: '인증하기' }).click();
  const resend = page.getByRole('button', { name: '재전송' });
  await expect(resend).toBeDisabled();
  await expect(page.getByText(/12초 후/)).toBeVisible();
  await page.clock.fastForward(13000);
  await page.getByRole('textbox', { name: '인증번호' }).fill('123456');
  await page.getByRole('button', { name: '확인', exact: true }).click();
  await expect(page.getByRole('timer')).toHaveText('00:00');
  await resend.click();
  await expect(page.getByText(/발송 한도/)).toBeVisible();
  await expect(resend).toBeDisabled();
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('처리방침 버전이 바뀌면 새 본문을 불러오고 다시 동의를 받는다', async ({
  page,
}) => {
  const email = 'member@example.test';
  await mockVerification(page, email);
  let version = 'v1';
  await page.route('**/api/v1/terms/privacy', (route) =>
    route.fulfill({
      json: {
        version,
        content: `## 변경된 처리방침 ${version}\n\n| 항목 | 목적 |\n| --- | --- |\n| 이메일 | 로그인 |`,
      },
    }),
  );
  await page.route('**/api/v1/auth/signup', (route) => {
    expect(route.request().postDataJSON().privacyConsent).toEqual({
      agreed: true,
      version,
    });
    version = 'v2';
    return route.fulfill({
      status: 409,
      json: { code: 'TERMS_VERSION_MISMATCH' },
    });
  });
  await page.goto('/signup');
  await verifyEmail(page, email);
  await page.getByPlaceholder('8~64자, 영문과 숫자 포함').fill('Example123');
  await page
    .getByPlaceholder('비밀번호를 다시 입력해 주세요')
    .fill('Example123');
  await page.getByRole('checkbox').check();
  const next = page.getByRole('button', { name: '다음' });
  await next.click();
  await expect(page.getByRole('alert')).toContainText('처리방침이 변경');
  await expect(next).toBeDisabled();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page.getByRole('button', { name: '보기' }).click();
  await expect(page.getByRole('dialog')).toContainText('변경된 처리방침 v2');
  await expect(page.getByRole('columnheader', { name: '목적' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '이메일' })).toBeVisible();
});
