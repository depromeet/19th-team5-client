import { expect, type Page, test } from '@playwright/test';
import { enterWaitingRoom, finishMicTest } from '../support/waitingRoom.ts';

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  },
  permissions: ['microphone'],
});

function collectIssues(page: Page) {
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
  return issues;
}

test('면접자는 마이크 확인 직후 내 자소서를 펼칠 수 있다', async ({ page }) => {
  const issues = collectIssues(page);
  expect((await enterWaitingRoom(page, 'interviewee'))?.status()).toBe(200);
  await finishMicTest(page);
  await page.getByRole('button', { name: '내 자소서 펼치기' }).click();
  await expect(
    page.getByRole('complementary', { name: '자기소개서 2문항' }),
  ).toBeVisible();
  expect(issues).toEqual([]);
});

test('면접관은 마이크 확인 직후 사전 질문지를 열 수 있다', async ({ page }) => {
  const issues = collectIssues(page);
  const response = await enterWaitingRoom(page, 'interviewer');
  expect(response?.status()).toBe(200);
  await finishMicTest(page);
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
  await expect(sheet).toBeHidden();
  expect(issues).toEqual([]);
});
