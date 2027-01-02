import { expect, type Page } from '@playwright/test';

type AvatarChoice = '남자 아바타' | '여자 아바타';

export async function verifyEmail(page: Page, email: string) {
  await expect(page.getByRole('button', { name: '인증하기' })).toBeVisible();
  const field = page.getByRole('textbox', { name: '이메일' });
  await field.fill(email);
  await page.getByRole('button', { name: '인증하기' }).click();
  await page.getByRole('textbox', { name: '인증번호' }).fill('123456');
  await page.getByRole('button', { name: '확인', exact: true }).click();
  await expect(page.getByRole('button', { name: '인증 완료' })).toBeDisabled();
  await expect(field).toHaveAttribute('readonly', '');
}

export async function mockVerification(
  page: Page,
  email: string,
  purpose = 'SIGNUP',
) {
  if (purpose === 'SIGNUP')
    await page.route('**/api/v1/terms/privacy', (route) =>
      route.fulfill({
        json: { version: 'v1', content: '개인정보 수집·이용 본문' },
      }),
    );
  await page.route('**/api/v1/auth/email-verifications', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ email, purpose });
    return route.fulfill({ status: 204 });
  });
  await page.route('**/api/v1/auth/email-verifications/confirm', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({
      email,
      purpose,
      code: '123456',
    });
    return route.fulfill({
      json: { verificationToken: 'test-verification', expiresIn: 600 },
    });
  });
}

export async function submitSignup(
  page: Page,
  email = 'tester@example.com',
  password = 'Example123',
) {
  const form = page.getByRole('region', { name: '방문 출입증부터 만들어요' });
  await verifyEmail(page, email);
  await form.getByPlaceholder('8~64자, 영문과 숫자 포함').fill(password);
  await form
    .getByPlaceholder('비밀번호를 한 번 더 입력해 주세요')
    .fill(password);
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: '다음' }).click();
  await expect(page).toHaveURL(/\/signup\/avatar(?:[?#].*)?$/);
}

export async function chooseAvatar(
  page: Page,
  nickname = '검증수달',
  avatar: AvatarChoice = '남자 아바타',
) {
  await page.getByRole('textbox', { name: '닉네임' }).fill(nickname);
  await page.getByRole('radio', { name: avatar }).press('Space');
  await page.getByRole('button', { name: '이 모습으로 할게요' }).click();
  await expect(page).toHaveURL('/signup/resume-guide');
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL('/signup/resume');
}

export async function skipResume(page: Page) {
  await page.getByRole('button', { name: '건너뛰기' }).click();
  const dialog = page.getByRole('dialog', { name: '여기까지만 작성할까요?' });
  await dialog.getByRole('button', { name: '확인' }).click();
  await expect(page).toHaveURL('/signup/pass');
}

export async function skipTutorial(page: Page) {
  await expect(page).toHaveURL('/tutorial');
  for (const name of ['튜토리얼을 시작할게요', '튜토리얼을 모두 건너뛸까요?']) {
    await page
      .getByRole('dialog', { name })
      .getByRole('button', { name: '건너뛰기', exact: true })
      .click();
  }
  await expect(page).toHaveURL('/lobby');
  await skipLobbyTour(page);
}

export async function skipLobbyTour(page: Page) {
  const tour = page.getByRole('dialog', { name: '방향키로 이동해 보세요' });
  await tour.getByRole('button', { name: '건너뛰기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export async function finishLobbyTour(page: Page) {
  const steps = [
    '방향키로 이동해 보세요',
    '면접방 예약',
    '예약한 면접 확인',
    '월드챗',
  ];
  for (const [index, title] of steps.entries()) {
    const tour = page.getByRole('dialog', { name: title, exact: true });
    const last = index === steps.length - 1;
    await expect(tour).toContainText(`${index + 1} / 4`);
    await expect(tour).toContainText(`4단계 중 ${index + 1}단계`);
    await expect(tour.getByRole('button', { name: '건너뛰기' })).toHaveCount(
      last ? 0 : 1,
    );
    const next = tour.getByRole('button', { name: last ? '시작하기' : '다음' });
    await expect(next).toBeInViewport({ ratio: 1 });
    await next.click();
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** 회원가입을 마쳐 방문 출입증을 받는다. 출입증이 있어야 면접을 예약할 수 있다. */
export async function issueVisitorPass(page: Page, email?: string) {
  await page.goto('/signup');
  await submitSignup(page, email);
  await chooseAvatar(page);
  await skipResume(page);
}
