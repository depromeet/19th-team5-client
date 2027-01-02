import { expect, type Page } from '@playwright/test';
import { test } from './support/account.ts';
import { verifyEmail } from './support/signup.ts';

async function expectErrorToast(page: Page, message: string) {
  const toast = page.getByRole('alert');
  await expect(toast).toHaveText(message);
  await expect(toast).toHaveCSS('position', 'fixed');
  await expect(toast).toBeInViewport();
  await expect(page.getByText(message, { exact: true })).toHaveCount(1);
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.clock.fastForward(2501);
  await expect(toast).toHaveCount(0);
  await expect(page.getByText(message, { exact: true })).toHaveCount(0);
}

test('인증 요청 과부하와 발송·확인 실패는 토스트로만 안내한다', async ({
  page,
}) => {
  await page.clock.install();
  const endpoint = '**/api/v1/auth/email-verifications';
  await page.route(endpoint, (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.route(
    endpoint,
    (route) =>
      route.fulfill({ status: 429, json: { code: 'TOO_MANY_REQUESTS' } }),
    { times: 1 },
  );
  await page.route(
    `${endpoint}/confirm`,
    (route) => route.fulfill({ status: 503 }),
    { times: 2 },
  );
  await page.goto('/signup');
  const email = page.getByRole('textbox', { name: '이메일' });
  await email.fill('member@example.test');
  const send = page.getByRole('button', { name: '인증하기' });
  await send.click();
  await expectErrorToast(page, '요청이 많아요. 잠시 후 다시 시도해 주세요.');
  await send.click();
  await expectErrorToast(
    page,
    '인증번호를 보내지 못했어요. 다시 시도해 주세요.',
  );
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await send.click();
  const code = page.getByRole('textbox', { name: '인증번호' });
  const confirm = page.getByRole('button', { name: '확인', exact: true });
  await code.fill('123456');
  for (let attempt = 0; attempt < 2; attempt++) {
    await confirm.click();
    await expectErrorToast(
      page,
      '인증번호를 확인하지 못했어요. 다시 시도해 주세요.',
    );
  }
  await expect(code).not.toHaveAttribute('aria-invalid', 'true');
  await code.fill('000000');
  await confirm.click();
  await expect(code).toHaveAccessibleDescription(
    '인증번호가 맞지 않아요 (1/5)',
  );
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('인증 완료 후 유효기간이 지나면 토스트를 표시하고 재인증할 수 있다', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/signup');
  await verifyEmail(page, 'member@example.test');
  await page.clock.fastForward(600001);
  await expectErrorToast(page, '이메일 인증이 만료됐어요. 다시 인증해 주세요.');
  await expect(page.getByRole('button', { name: '인증하기' })).toBeEnabled();
  await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
});

for (const [status, code, message] of [
  [
    400,
    'VERIFICATION_TOKEN_INVALID',
    '이메일 인증이 만료됐어요. 다시 인증해 주세요.',
  ],
  [
    400,
    'INVALID_PASSWORD_FORMAT',
    '비밀번호는 8~64자로 영문과 숫자를 포함해야 해요.',
  ],
  [
    409,
    'TERMS_VERSION_MISMATCH',
    '개인정보 처리방침이 변경됐어요. 새 내용을 확인하고 다시 동의해 주세요.',
  ],
  [503, 'UNAVAILABLE', '계정 정보를 처리하지 못했어요. 다시 시도해 주세요.'],
] as const) {
  test(`가입 요청 오류 ${code}는 인증 완료 토스트를 대체한다`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.route('**/api/v1/auth/signup', (route) =>
      route.fulfill({ status, json: { code } }),
    );
    await page.goto('/signup');
    await verifyEmail(page, 'member@example.test');
    await page.getByPlaceholder('8~64자, 영문과 숫자 포함').fill('Example123');
    await page
      .getByPlaceholder('비밀번호를 한 번 더 입력해 주세요')
      .fill('Example123');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: '다음' }).click();
    await expectErrorToast(page, message);
    await expect(page).toHaveURL('/signup');
  });
}

test('처리방침 최초 조회 실패는 가입 본문에서 재시도하며 입력값을 유지한다', async ({
  page,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route(
    '**/api/v1/terms/privacy',
    (route) => route.fulfill({ status: 503 }),
    { times: 3 },
  );
  await page.goto('/signup');
  const email = page.locator('input[name=email]');
  await email.fill('member@example.test');
  await expect(
    page.getByRole('heading', { name: '처리방침을 불러오지 못했어요.' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(email).toHaveValue('member@example.test');
  await page.getByRole('button', { name: '보기' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('개인정보 수집·이용 본문');
  await expect(dialog.getByRole('checkbox')).not.toBeChecked();
});

test('처리방침을 읽는 도중 연 모달은 본문에서 복구하고 동의 상태를 유지한다', async ({
  page,
}) => {
  let finish: () => void = () => {};
  const pending = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route(
    '**/api/v1/terms/privacy',
    async (route) => {
      await pending;
      await route.fulfill({ status: 403 });
    },
    { times: 1 },
  );
  await page.goto('/signup');
  await page.getByRole('button', { name: '보기' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('처리방침을 불러오고 있어요.');
  finish();
  await expect(dialog.getByRole('alert')).toContainText(
    '처리방침을 불러오지 못했어요.',
  );
  await dialog.getByRole('button', { name: '다시 시도' }).click();
  await expect(dialog).toContainText('개인정보 수집·이용 본문');
  await expect(dialog.getByRole('checkbox')).not.toBeChecked();
});
