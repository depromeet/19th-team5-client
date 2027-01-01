import { expect } from '@playwright/test';
import { test } from './support/account.ts';
import {
  skipResume,
  skipTutorial,
  submitSignup,
  verifyEmail,
} from './support/signup.ts';

test('가입 정보를 검증한 뒤 아바타로 이동하고 뒤로 가면 가입 폼으로 돌아간다', async ({
  page,
}) => {
  await page.goto('/');
  await page.goto('/signup/?from=home#nickname');
  await expect(
    page.getByRole('heading', { name: '방문 출입증부터 만들어요' }),
  ).toBeVisible();
  await verifyEmail(page, 'tester@example.com');
  const password = page.getByPlaceholder('8~64자, 영문과 숫자 포함');
  await password.fill('short');
  await page
    .getByPlaceholder('비밀번호를 한 번 더 입력해 주세요')
    .fill('short');
  const next = page.getByRole('button', { name: '다음' });
  await expect(next).toBeDisabled();
  await expect(password).toHaveAttribute('aria-invalid', 'true');
  await password.fill('Example123');
  await page.getByRole('checkbox').check();
  await expect(next).toBeDisabled();
  await expect(page.getByText('비밀번호가 일치하지 않아요')).toBeVisible();

  await page
    .getByPlaceholder('비밀번호를 한 번 더 입력해 주세요')
    .fill('Example123');
  await page.getByRole('checkbox').uncheck();
  await expect(next).toBeDisabled();
  await page.getByRole('checkbox').check();
  await next.click();
  await expect(page).toHaveURL(/\/signup\/avatar\?from=home#nickname$/);
  await expect(page.getByRole('textbox', { name: '닉네임' })).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole('heading', { name: '방문 출입증부터 만들어요' }),
  ).toBeVisible();
  await expect(password).toBeEmpty();
  await page.goBack();
  await expect(page).toHaveURL('/lobby');
});

test('닉네임은 공백 포함 6자까지 허용하고 아바타를 선택해야 다음으로 이동한다', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await page
    .getByRole('main')
    .getByRole('link', { name: '회원가입', exact: true })
    .click();
  await submitSignup(page);
  const confirm = page.getByRole('button', { name: '이 모습으로 할게요' });
  const nickname = page.getByRole('textbox', { name: '닉네임' });
  await expect(confirm).toBeDisabled();
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(
    page.getByRole('slider', { name: '여자 아바타 좌우 돌려보기' }),
  ).toBeVisible();
  await nickname.fill('차분한 수달');
  await expect(page.getByText('6 / 6')).toBeVisible();
  await expect(confirm).toBeDisabled();
  await page.getByLabel('남자 아바타', { exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(
    page.getByRole('slider', { name: '남자 아바타 좌우 돌려보기' }),
  ).toBeVisible();
  await expect(confirm).toBeEnabled();
  await nickname.fill('차분한 수달달');
  await expect(page.getByText('7 / 6')).toBeVisible();
  await expect(nickname).toHaveAttribute('aria-invalid', 'true');
  await expect(confirm).toBeDisabled();
  await nickname.fill('  ');
  await expect(confirm).toBeDisabled();
  await nickname.fill('차분한 수달');
  await confirm.click();
  await expect(page).toHaveURL('/signup/resume-guide');
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL('/signup/resume');
  await expect(page.getByRole('textbox', { name: '경험 제목' })).toBeVisible();
  await page.getByRole('textbox', { name: '경험 제목' }).click();
  await page.goBack();
  const leave = page.getByRole('dialog', { name: '여기까지만 작성할까요?' });
  await expect(leave).toBeVisible();
  await leave.getByRole('button', { name: '확인' }).click();
  await expect(page).toHaveURL('/signup/resume-guide');
  // 뒤로가기는 예약 조회가 끝나기 전에 주소부터 바뀐다.
  await expect(
    page.getByRole('button', { name: '이력서 작성하기' }),
  ).toBeVisible();
  await page.goBack();
  await expect(nickname).toHaveValue('차분한 수달');
  await expect(page.getByRole('radio', { name: '남자 아바타' })).toBeChecked();
  await confirm.click();
  await skipResume(page);
  await expect(
    page.getByRole('heading', { name: /출입증 나왔어요/ }),
  ).toBeVisible();
  const issuedPass = page.getByRole('img', {
    name: /차분한 수달님의 MOING 방문 출입증/,
  });
  await expect(issuedPass).toBeVisible();
  await page.reload();
  await expect(issuedPass).toBeVisible();
  await page.goto('/signup/avatar');
  await expect(page).toHaveURL('/signup/pass');
  await expect(issuedPass).toBeVisible();
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
  await skipTutorial(page);
  await expect(page).toHaveURL('/lobby');
  await page.getByRole('button', { name: '예약된 면접 펼치기' }).click();
  await expect(
    page.getByRole('heading', { name: '예약된 면접이 없습니다' }),
  ).toBeVisible();
  await expect(page.getByText('요청한 면접방이 열렸어요.')).toBeHidden();
});

test('가입 정보가 없는 직접 접근을 처리하고 모바일에서 랜덤 이름과 아바타를 변경한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/signup/resume');
  await expect(page).toHaveURL('/signup');
  await submitSignup(page);
  await page.goto('/signup/resume');
  await expect(page).toHaveURL('/signup/avatar');
  const draw = page.getByRole('button', { name: '랜덤으로 뽑기' });
  const nickname = page.getByRole('textbox', { name: '닉네임' });
  await draw.click();
  await expect(nickname).not.toHaveValue('');
  const first = await nickname.inputValue();
  await draw.click();
  await expect(nickname).not.toHaveValue(first);
  await page.getByRole('radio', { name: '남자 아바타' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: '여자 아바타' })).toBeChecked();
  const rotate = page.getByRole('slider', {
    name: '여자 아바타 좌우 돌려보기',
  });
  await expect(rotate).toHaveAttribute('aria-busy', 'false', {
    timeout: 15000,
  });
  await expect(rotate.locator('canvas')).toBeVisible();
  await expect(page.getByAltText('여자 아바타 전신 미리보기')).toHaveCount(0);
  const bounds = await rotate.boundingBox();
  if (!bounds) throw new Error('아바타를 찾을 수 없어요.');
  const { x, y, width, height } = bounds;
  await page.mouse.move(x + width / 4, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + (width * 3) / 4, y + height / 2);
  await page.mouse.up();
  await expect(rotate).toHaveAttribute('aria-valuenow', '180');
  await rotate.press('ArrowLeft');
  await expect(rotate).toHaveAttribute('aria-valuenow', '165');
  await rotate.press('Home');
  await expect(rotate).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('button', { name: '이 모습으로 할게요' }).click();
  await expect(page).toHaveURL('/signup/resume-guide');
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL('/signup/resume');
  await expect(
    page.getByRole('heading', { name: '경험을 쓸수록 질문이 날카로워져요' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: '경험 제목' }).click();
  await page.goBack();
  const leave = page.getByRole('dialog', { name: '여기까지만 작성할까요?' });
  await expect(leave).toBeVisible();
  await leave.getByRole('button', { name: '확인' }).click();
  await expect(page).toHaveURL('/signup/resume-guide');
  await expect(
    page.getByRole('button', { name: '이력서 작성하기' }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('radio', { name: '여자 아바타' })).toBeChecked();
  await expect(rotate).toBeVisible();
});

test('WebGL을 지원하지 않을 때만 아바타 정면 사진을 보여준다', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (type: string, ...args: unknown[]) {
        return type === 'webgl2'
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto('/signup');
  await submitSignup(page);
  await expect(page.getByAltText('여자 아바타 전신 미리보기')).toHaveAttribute(
    'src',
    '/images/signup/girl.png',
  );
  await expect(page.getByRole('slider')).toHaveCount(0);
  await page.getByRole('radio', { name: '남자 아바타' }).press('Space');
  await expect(page.getByAltText('남자 아바타 전신 미리보기')).toHaveAttribute(
    'src',
    '/images/signup/boy.png',
  );
});
