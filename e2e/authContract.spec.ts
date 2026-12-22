import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { chooseAvatar, skipTutorial, submitSignup } from './support/signup.ts';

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

for (const [label, method, endpoint] of [
  ['로그아웃', 'POST', '/api/v1/auth/logout'],
  ['회원탈퇴', 'DELETE', '/api/v1/members/me'],
]) {
  test(`My Page ${label} confirms first and ends the session only after success`, async ({
    page,
  }) => {
    let attempts = 0;
    let release = () => {};
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/v1/**', async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path === '/api/v1/auth/reissue')
        return route.fulfill({ json: { accessToken: 'test' } });
      if (path === endpoint && request.method() === method) {
        expect(request.postData()).toBeNull();
        expect(request.headers().authorization).toBe(
          method === 'DELETE' ? 'Bearer test' : undefined,
        );
        attempts++;
        if (attempts === 1) return route.fulfill({ status: 500 });
        await pending;
        return route.fulfill({ status: 204 });
      }
      expect(request.method()).toBe('GET');
      if (path === '/api/v1/members/me')
        return route.fulfill({
          json: {
            email: 'member@example.test',
            nickname: '수달',
            avatarId: 1,
            createdAt: '2026-01-01T00:00:00Z',
          },
        });
      return route.fulfill({ json: { items: [] } });
    });
    await page.goto('/login');
    await page.evaluate(() => localStorage.setItem('moing:session', 'test'));
    await page.goto('/my-page');
    const trigger = page.getByRole('button', { name: label, exact: true });
    const dialog = page.getByRole('dialog');
    await expect(
      page.getByRole('button', { name: '내 정보 수정' }),
    ).toBeVisible();
    await trigger.evaluate((element) =>
      element.scrollIntoView({ block: 'center' }),
    );
    const scrollY = () => page.evaluate(() => window.scrollY);
    const before = await scrollY();
    if (method === 'DELETE') expect(before).toBeGreaterThan(0);
    await trigger.click();
    await expect(dialog).toBeVisible();
    expect(await scrollY()).toBe(before);
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(dialog).toBeHidden();
    expect(await scrollY()).toBe(before);
    expect(attempts).toBe(0);
    await trigger.click();
    const withdrawing = method === 'DELETE';
    await expect(dialog).toHaveAccessibleName(
      withdrawing ? '정말 탈퇴할까요?' : '로그아웃할까요?',
    );
    await expect(dialog).toHaveAccessibleDescription(
      withdrawing
        ? '탈퇴하면 면접 기록, 받은 피드백, 면접권이 모두 사라져요. 탈퇴한 계정은 되돌릴 수 없어요.'
        : '로그인 하면 다시 서비스를 이용할 수 있어요.',
    );
    const confirm = dialog.getByRole('button', {
      name: withdrawing ? '탈퇴하기' : '로그아웃',
    });
    await confirm.click();
    await expect(dialog.getByRole('alert')).toContainText('다시 시도');
    const session = () =>
      page.evaluate(() => localStorage.getItem('moing:session'));
    expect(await session()).toBe('test');
    await confirm.dblclick();
    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('button', { name: '취소' })).toBeDisabled();
    release();
    await expect(page).toHaveURL('/login');
    expect(attempts).toBe(2);
    expect(await session()).toBeNull();
    await page.goto('/my-page');
    await expect(page).toHaveURL('/login');
  });
}
