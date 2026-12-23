import { expect, test } from '@playwright/test';
import { disableWebGL } from './support/webgl.ts';

test('3D를 지원하지 않는 모바일에서도 로비와 로그인에 진입할 수 있다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/');
  await expect(page.locator('#top canvas')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByRole('link', { name: '로비 둘러보기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await page.goBack();
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await expect(page).toHaveURL('/login');
});

test('품앗이 면접 소개에 면접자와 면접관 출입증을 표시한다', async ({
  page,
}) => {
  await page.goto('/');
  const illustration = page.getByRole('img', {
    name: '차분한 면접자의 방문증과 냉철한 면접관의 사원증',
  });
  await illustration.scrollIntoViewIfNeeded();
  for (const kind of ['visitor', 'employee']) {
    const card = illustration.locator(`[data-pass-card="${kind}-M"]`);
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('width', '220');
    await expect(card).toHaveAttribute('height', '300');
    await expect(card).toHaveJSProperty('naturalWidth', 660);
  }
});

test('역할별 안내를 전환하고 면접 기록 미리보기를 양방향으로 순환한다', async ({
  page,
}) => {
  await page.goto('/');
  const interviewer = page.getByRole('tab', { name: '면접관' });
  await expect(interviewer).toHaveAttribute('aria-selected', 'true');
  await interviewer.press('ArrowRight');
  await expect(page.getByRole('tab', { name: '면접자' })).toBeFocused();
  const panel = page.getByRole('tabpanel', { name: '면접자' });
  await expect(panel.getByRole('listitem')).toHaveCount(3);
  await expect(panel).toContainText('녹음과 피드백으로 복기해요');
  await interviewer.click();
  await expect(panel).toBeHidden();

  const preview = page.getByRole('region', { name: '면접 기록 미리보기' });
  const next = preview.getByRole('button', { name: '다음 기능' });
  const previous = preview.getByRole('button', { name: '이전 기능' });
  const heading = preview.getByRole('heading');
  await expect(heading).toContainText('답변을 그대로 녹음해요');
  await previous.click();
  await expect(heading).toContainText('점수 말고 키워드로 복기해요');
  await next.click();
  await expect(heading).toContainText('답변을 그대로 녹음해요');
  await next.click();
  await expect(heading).toContainText('질문의도를 파악해요');
  await expect(
    preview.getByRole('img', {
      name: '질문 의도와 모범 답변 방향을 읽고 내 녹음을 다시 듣는 화면 예시',
    }),
  ).toBeVisible();
});

test.describe('모바일 면접 기록 미리보기', () => {
  test.use({
    viewport: { width: 320, height: 480 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });

  test('같은 위치를 연속으로 눌러 모든 기능을 순환한다', async ({ page }) => {
    await page.goto('/');
    const preview = page.getByRole('region', { name: '면접 기록 미리보기' });
    const next = preview.getByRole('button', { name: '다음 기능' });
    const { x, y } = await next.evaluate(async (button) => {
      await document.fonts.ready;
      button.scrollIntoView({ block: 'center', behavior: 'instant' });
      const rect = button.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });

    for (const name of [
      '질문의도를 파악해요',
      '점수 말고 키워드로 복기해요',
      '답변을 그대로 녹음해요',
    ]) {
      await page.touchscreen.tap(x, y);
      await expect(preview.getByRole('heading', { name })).toBeVisible();
    }
  });
});

test('질문 분류 탭은 방향키로 순환하고 Home과 End로 양 끝을 선택한다', async ({
  page,
}) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: '질문 분류' });
  await tabs.getByRole('tab', { name: '서비스 이용' }).focus();
  for (const [key, name] of [
    ['ArrowLeft', '예약과 면접권'],
    ['ArrowRight', '서비스 이용'],
    ['End', '예약과 면접권'],
    ['Home', '서비스 이용'],
  ]) {
    await page.keyboard.press(key);
    await expect(tabs.getByRole('tab', { name, selected: true })).toBeFocused();
    await expect(page.getByRole('tabpanel', { name })).toBeVisible();
  }
});

test('FAQ는 한 번에 한 답변만 열리고 분류를 바꾸면 접힌다', async ({
  page,
}) => {
  await page.goto('/');
  const questions = page.getByRole('tabpanel', { name: '서비스 이용' });
  await expect(questions.locator('summary')).toHaveCount(6);
  await expect(page.locator('details[open]')).toHaveCount(0);
  await questions.locator('summary').first().click();
  await expect(questions.getByText(/얼굴을 드러내는 부담 없이/)).toBeVisible();
  await questions.locator('summary').nth(1).click();
  await expect(questions.getByText(/얼굴을 드러내는 부담 없이/)).toBeHidden();
  await expect(questions.getByText(/첫 화면에서/)).toBeVisible();

  for (const name of ['면접 진행', '예약과 면접권']) {
    await page.getByRole('tab', { name }).click();
    const panel = page.getByRole('tabpanel', { name });
    await expect(panel.locator('summary')).toHaveCount(5);
    await expect(panel.locator('details[open]')).toHaveCount(0);
    await panel.locator('summary').first().click();
    await expect(panel.locator('details[open]')).toHaveCount(1);
  }
  await page.getByRole('tab', { name: '서비스 이용' }).click();
  await expect(questions.locator('details[open]')).toHaveCount(0);
});
