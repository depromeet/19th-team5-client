import { expect } from '@playwright/test';
import { test } from './support/account.ts';
import { submitSignup, verifyEmail } from './support/signup.ts';

const address = 'reset-member@example.com';
const oldPassword = 'Original123';
const newPassword = 'Updated123';

test('가입한 주소로 인증한 뒤에만 새 비밀번호를 설정하고 다시 로그인한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const signup = await page.context().newPage();
  await signup.goto('/signup');
  await submitSignup(signup, address, oldPassword);
  await signup.close();
  await page.goto('/login');
  await page.getByRole('link', { name: '비밀번호 찾기' }).click();
  const change = page.getByRole('button', { name: '비밀번호 바꾸기' });
  await expect(change).toBeDisabled();
  await page
    .getByRole('textbox', { name: '이메일' })
    .fill('unknown@example.com');
  await page.getByRole('button', { name: '인증하기' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('textbox', { name: '이메일' }).clear();
  await expect(page.getByRole('textbox', { name: '인증번호' })).toHaveCount(0);
  await verifyEmail(page, address.toUpperCase());
  const password = page.getByPlaceholder('8~64자, 영문과 숫자 포함');
  const confirmation = page.getByPlaceholder('비밀번호를 다시 입력해 주세요');
  await password.fill(newPassword);
  await confirmation.fill(oldPassword);
  await expect(change).toBeDisabled();
  await expect(confirmation).toHaveAccessibleDescription(
    '비밀번호가 서로 달라요',
  );
  await confirmation.fill(newPassword);
  await change.click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('status')).toContainText('비밀번호를 변경했어요');
  const login = page.getByRole('region', { name: '출입증 확인할게요' });
  await login.getByRole('textbox', { name: '이메일' }).fill(address);
  const loginPassword = login.getByPlaceholder('비밀번호를 입력해 주세요');
  await loginPassword.fill(oldPassword);
  await loginPassword.press('Enter');
  await expect(login.getByRole('alert')).toHaveText(
    '이메일 또는 비밀번호를 확인해 주세요.',
  );
  await expect(loginPassword).toHaveAttribute('aria-invalid', 'true');
  await loginPassword.fill(newPassword);
  await loginPassword.press('Enter');
  await expect(page).toHaveURL('/signup/avatar');
  await page.goto('/reset-password');
  await expect(change).toBeDisabled();
  expect(
    await page.evaluate(
      (values) =>
        values.every(
          (value) =>
            !JSON.stringify([sessionStorage, localStorage]).includes(value),
        ),
      [oldPassword, newPassword],
    ),
  ).toBe(true);
});

test('인증 완료 후 10분이 지났거나 새로고침하면 다시 인증해야 한다', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/signup');
  await submitSignup(page, address, oldPassword);
  await page.goto('/forgot-password');
  await verifyEmail(page, address);
  await page.clock.fastForward(601000);
  await expect(page.getByText(/이메일 인증이 만료/)).toBeVisible();
  await verifyEmail(page, address);
  await page.reload();
  await expect(page.getByRole('button', { name: '인증하기' })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: '비밀번호 바꾸기' }),
  ).toBeDisabled();
});
