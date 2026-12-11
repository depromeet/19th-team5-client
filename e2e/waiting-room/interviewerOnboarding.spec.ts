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

test('면접관 안내는 네 단계를 오가고 마지막 버튼으로 대기실을 연다', async ({
  page,
}) => {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      issues.push(message.text());
  });
  const response = await page.goto(
    '/interviews/ui-preview-interviewer/waiting-room',
  );
  expect(response?.status()).toBe(200);
  await finishMicTest(page, false);
  const guide = page.getByRole('dialog');
  await expect(
    page.getByRole('dialog', { name: '대기실에 입장했어요' }),
  ).toBeVisible();
  await expect(
    guide.getByText('면접까지 15:00', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '사전 작성된 질문지를 확인해요' }),
  ).toBeVisible();
  await expect(
    guide.getByText('작성한 질문 3개', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '이전', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '대기실에 입장했어요' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '면접이 시작되면 질문을 골라요' }),
  ).toBeVisible();
  await expect(guide.getByText('질문하기', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '면접을 마치면 면접권을 1장 받아요' }),
  ).toBeVisible();
  await expect(guide.getByText('+1장', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '대기실 둘러보기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const toggle = page.getByRole('button', { name: '내 사전 질문 펼치기' });
  await expect(toggle).toBeVisible();
  await toggle.click();
  const peek = page.getByRole('complementary', { name: '작성한 질문 0개' });
  await expect(peek).toContainText('면접자 A질문 0개');
  await expect(peek).toContainText('면접자 B질문 0개');
  await peek.getByRole('button', { name: '상세보기' }).click();
  const sheet = page.getByRole('dialog', { name: '작성한 질문지' });
  await expect(sheet.getByRole('textbox')).toHaveCount(0);
  await sheet.getByRole('button', { name: '면접자 B로 변경' }).click();
  await expect(
    sheet.getByRole('region', { name: '면접자 A 서류' }),
  ).toHaveCount(0);
  await expect(
    sheet.getByRole('region', { name: '면접자 B 서류' }),
  ).toBeVisible();
  await sheet.getByRole('button', { name: '대기실로 돌아가기' }).click();
  expect(issues).toEqual([]);
});
