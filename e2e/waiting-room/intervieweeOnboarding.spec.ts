import { expect, test } from '@playwright/test';
import { finishMicTest } from '../support/waitingRoom.ts';

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  },
  permissions: ['microphone'],
});

test('면접자 안내를 마치면 서류를 열 수 있다', async ({ page }) => {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      issues.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400)
      issues.push(`${response.status()} ${response.url()}`);
  });
  expect(
    (await page.goto('/interviews/ui-preview/waiting-room'))?.status(),
  ).toBe(200);
  await finishMicTest(page, false);
  for (const [index, [title, example]] of [
    ['대기실에 입장했어요', '4/4 준비 완료'],
    ['면접 도우미와 면접 연습을 할 수 있어요', '1분 자기소개, 시작해볼까요?'],
    ['면접이 시작되면 자리에 앉아요', '답변 녹음 중 00:42'],
    ['면접이 끝나면 결과표를 받아요', '구체적인 사례'],
  ].entries()) {
    const step = page.getByRole('dialog', { name: title });
    await expect(step).toBeVisible();
    await expect(step.getByText(example, { exact: true })).toBeVisible();
    await step
      .getByRole('button', {
        name: index === 3 ? '대기실 둘러보기' : '다음',
        exact: true,
      })
      .click();
  }
  await expect(
    page.getByRole('button', { name: '내 자소서 펼치기' }),
  ).toBeVisible();
  expect(issues).toEqual([]);
});
