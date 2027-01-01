import { expect } from '@playwright/test';
import { test } from './support/account.ts';

test('6자리 확인, 5회 오류, 재전송 대기와 5분 만료를 처리한다', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/signup');
  const email = page.getByRole('textbox', { name: '이메일' });
  const send = page.getByRole('button', { name: '인증하기' });
  const resend = page.getByRole('button', { name: '재전송' });
  const code = page.getByRole('textbox', { name: '인증번호' });
  const confirm = page.getByRole('button', { name: '확인', exact: true });
  for (const bad of [
    'invalid',
    '한글@example.com',
    'a..b@example.com',
    `${'a'.repeat(245)}@example.com`,
  ]) {
    await email.fill(bad);
    await expect(send).toBeDisabled();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
  }
  await email.fill('tester@example.com');
  await send.click();
  await expect(resend).toBeDisabled();
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(code).toHaveAttribute('placeholder', '인증번호 6자리');
  await expect(code).toHaveAccessibleDescription(
    '메일로 전송된 인증번호 6자리를 입력해 주세요',
  );
  await code.fill('abc01234');
  await expect(code).toHaveValue('01234');
  await expect(confirm).toBeDisabled();
  await code.fill('000000');
  for (let count = 1; count <= 5; count++) {
    await confirm.click();
    if (count < 5)
      await expect(code).toHaveAccessibleDescription(new RegExp(`${count}/5`));
  }
  await expect(code).toBeEmpty();
  await expect(code).toHaveAccessibleDescription(
    '5번 틀려서 인증번호가 무효가 됐어요. 재전송으로 다시 받아 주세요',
  );
  await expect(confirm).toBeDisabled();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.clock.fastForward(61000);
  await resend.click();
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await page.clock.fastForward(121000);
  await expect(page.getByText(/스팸함/)).toBeVisible();
  await code.fill('123456');
  await page.clock.fastForward(180000);
  await expect(page.getByRole('timer')).toHaveText('00:00');
  await expect(code).toHaveAccessibleDescription(
    '인증 시간이 지났어요. 인증번호를 다시 받아 주세요',
  );
  await expect(code).toBeEmpty();
  await expect(confirm).toBeDisabled();
  await resend.click();
  await expect(code).toBeEditable();
  await email.fill('another@example.com');
  await expect(code).toHaveCount(0);
  await expect(send).toBeEnabled();
});

for (const [name, path] of [
  ['로그인', '/login'],
  ['비밀번호 찾기', '/forgot-password'],
]) {
  test(`인증 메일 미수신 안내에서 ${name} 화면으로 이동한다`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/signup');
    const main = page.getByRole('main');
    const link = main.getByRole('link', { name, exact: true });
    await main
      .getByRole('textbox', { name: '이메일' })
      .fill('mail@example.com');
    await main.getByRole('button', { name: '인증하기' }).click();
    await expect(main.getByRole('timer')).toBeVisible();
    await page.clock.fastForward(61000);
    await expect(main.getByRole('button', { name: '재전송' })).toBeEnabled();
    await expect(link).toHaveCount(0);
    await page.clock.fastForward(60000);
    await expect(link).toBeVisible();
    const code = main.getByRole('textbox', { name: '인증번호' });
    await code.fill('123456');
    await code.press('Tab');
    await expect(main.getByRole('button', { name: '확인' })).toBeFocused();
    await link.click();
    await expect(page).toHaveURL(path);
  });
}

test('첫 요청에서 하루 한도를 초과해도 재전송과 확인이 잠긴다', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/email-verifications', (route) =>
    route.fulfill({ status: 429, json: { code: 'EMAIL_CODE_DAILY_LIMIT' } }),
  );
  await page.goto('/signup');
  const email = page.getByRole('textbox', { name: '이메일' });
  await email.fill('limited@example.com');
  await page.getByRole('button', { name: '인증하기' }).click();
  await expect(page.getByRole('button', { name: '재전송' })).toBeDisabled();
  const code = page.getByRole('textbox', { name: '인증번호' });
  await expect(code).toHaveAttribute('readonly', '');
  await expect(code).toHaveAccessibleDescription(
    '인증번호를 받을 수 없어 인증을 진행할 수 없어요',
  );
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '확인' })).toBeDisabled();
  await email.fill('other@example.com');
  await expect(code).toHaveCount(0);
  await expect(page.getByRole('button', { name: '인증하기' })).toBeEnabled();
});

test('처리방침을 불러오는 중에 연 동의 창에 본문이 표시된다', async ({
  page,
}) => {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/terms/privacy', async (route) => {
    await pending;
    await route.fulfill({
      json: { version: 'v1', content: '개인정보 수집·이용 본문' },
    });
  });

  await page.goto('/signup');
  await page.getByRole('button', { name: '보기' }).click();
  const dialog = page.getByRole('dialog');
  const checkbox = dialog.getByRole('checkbox');
  const confirm = dialog.getByRole('button', { name: '확인' });
  await expect(dialog).toContainText('처리방침을 불러오고 있어요.');
  await expect(checkbox).toBeDisabled();
  await expect(confirm).toBeDisabled();

  release();
  await expect(dialog).toContainText('개인정보 수집·이용 본문');
  await expect(checkbox).not.toBeChecked();
  await expect(confirm).toBeDisabled();
  await checkbox.check();
  await confirm.click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('checkbox')).toBeChecked();
});

test('약관 확인 전 취소하면 동의가 반영되지 않고 확인 후에만 가입할 수 있다', async ({
  page,
}) => {
  await page.goto('/signup');
  const view = page.getByRole('button', { name: '보기' });
  const dialog = page.getByRole('dialog');
  const confirm = dialog.getByRole('button', { name: '확인' });
  const next = page.getByRole('button', { name: '다음' });
  const password = page.getByPlaceholder('8~64자, 영문과 숫자 포함');
  const confirmation = page.getByPlaceholder(
    '비밀번호를 한 번 더 입력해 주세요',
  );
  const value = `${'a'.repeat(63)}1`;
  await password.fill(value);
  await confirmation.fill(value);
  await view.click();
  await expect(confirm).toBeDisabled();
  await dialog.getByRole('checkbox').check();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await view.click();
  await dialog.getByRole('checkbox').check();
  await confirm.click();
  await expect(page.getByRole('checkbox')).toBeChecked();
  await expect(next).toBeDisabled();
  await page
    .getByRole('textbox', { name: '이메일' })
    .fill('tester@example.test');
  await page.getByRole('button', { name: '인증하기' }).click();
  await page.getByRole('textbox', { name: '인증번호' }).fill('123456');
  await page.getByRole('button', { name: '확인', exact: true }).click();
  await expect(next).toBeEnabled();
  await password.fill(`${value}2`);
  await confirmation.fill(`${value}2`);
  await expect(next).toBeDisabled();
  await expect(password).toHaveAttribute('aria-invalid', 'true');
});

test('하루 5회 발송 후 한국 시간 자정에 다시 요청할 수 있다', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/api/v1/auth/email-verifications', (route) =>
    ++requests === 6
      ? route.fulfill({ status: 429, json: { code: 'EMAIL_CODE_DAILY_LIMIT' } })
      : route.fulfill({ status: 204 }),
  );
  await page.clock.install({ time: new Date('2026-12-22T23:50:00+09:00') });
  await page.goto('/signup');
  const email = page.getByRole('textbox', { name: '이메일' });
  const send = page.getByRole('button', { name: '인증하기' });
  const resend = page.getByRole('button', { name: '재전송' });
  await email.fill('midnight@example.com');
  await send.click();
  for (let n = 0; n < 5; n++) {
    await expect(page.getByRole('timer')).toHaveText('05:00');
    await expect(resend).toBeDisabled();
    await page.clock.fastForward(62000);
    const response = page.waitForResponse('**/api/v1/auth/email-verifications');
    await resend.click();
    expect((await response).status()).toBe(n === 4 ? 429 : 204);
  }
  await expect(
    page.getByText('오늘은 인증번호를 더 보낼 수 없어요 (하루 5회).'),
  ).toBeVisible();
  await expect(resend).toBeDisabled();
  await page.clock.fastForward(310000);
  await send.click();
  await expect(page.getByRole('timer')).toHaveText('05:00');
});
