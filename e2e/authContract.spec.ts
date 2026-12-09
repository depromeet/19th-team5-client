import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect } from '@playwright/test';
import { build, preview } from 'vite';
import { chooseAvatar, submitSignup } from './support/signup.ts';

const test = base.extend({
  baseURL: async ({ browserName }, use) => {
    const outDir = await mkdtemp(join(tmpdir(), `moing-auth-${browserName}-`));
    const config = {
      build: { outDir },
      logLevel: 'error' as const,
      define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/') },
    };
    await build(config);
    const server = await preview({
      ...config,
      preview: { port: 0, host: '127.0.0.1' },
    });
    try {
      const address = server.httpServer?.address();
      if (!address || typeof address === 'string')
        throw new Error('Missing port');
      await use(`http://127.0.0.1:${address.port}`);
    } finally {
      await server.close();
      await rm(outDir, { recursive: true, force: true });
    }
  },
});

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
  let logoutCount = 0;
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
      expect(req.postDataJSON()).toEqual({ email, password });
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
    if (path.endsWith('/logout')) {
      logoutCount++;
      return route.fulfill({ status: 204 });
    }
    expect(req.headers().authorization).toBe(`Bearer ${token}`);
    if (path.endsWith('/onboarding')) {
      if (refreshCount === 0)
        return route.fulfill({ status: 401, json: { code: 'INVALID_TOKEN' } });
      expect(req.postDataJSON()).toEqual({
        nickname: '검증수달',
        avatarId: 1,
        careerLevel: 'OVER_3Y',
      });
      Object.assign(member, req.postDataJSON());
    } else expect(path).toBe('/api/v1/members/me');
    return route.fulfill({ json: member });
  });
  await page.goto('/lobby');
  await page
    .getByRole('button', { name: 'Space 예약 키오스크 사용하기' })
    .press('Space');
  await page.getByRole('main').getByRole('link', { name: '회원가입' }).click();
  await submitSignup(page, email, password);
  await chooseAvatar(page);
  await page.getByRole('button', { name: '건너뛰기' }).click();
  const dialog = page.getByRole('dialog');
  const complete = dialog.getByRole('button', { name: '완료' });
  await expect(complete).toBeDisabled();
  await dialog.getByRole('radio', { name: '3년 이상' }).press('Space');
  await complete.click();
  await expect(page).toHaveURL('/signup/pass');
  expect(refreshCount).toBe(1);
  await page.reload();
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
  expect(refreshCount).toBe(2);
  await page
    .getByRole('button', { name: 'Space 예약 키오스크 사용하기' })
    .press('Space');
  await expect(page).toHaveURL('/reservations');
  await page.goto('/');
  await page.getByRole('button', { name: '로그아웃' }).click();
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  expect(logoutCount).toBe(1);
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
