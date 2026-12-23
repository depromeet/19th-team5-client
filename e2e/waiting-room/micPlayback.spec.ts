import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import {
  enterWaitingRoom,
  micTestDialog,
  voiceReviewDialog,
} from '../support/waitingRoom.ts';

// Chromium의 가상 입력 장치를 사용해 브라우저 고유의 녹음·재생 경로를 검증한다.
test.use({
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  },
});

test('버튼을 누르지 않아도 10초가 되면 녹음이 끝나고 두 버튼과 재생 컨트롤이 나타난다', async ({
  page,
}) => {
  await enterWaitingRoom(page, 'interviewee');
  const capture = micTestDialog(page);
  const review = voiceReviewDialog(page);
  await expect(capture.getByText('듣고 있어요')).toBeVisible();
  await expect(review).toBeHidden();
  await expect(capture.getByText('00:09')).toBeVisible({ timeout: 11_000 });
  await expect(review.getByText('00:10')).toBeVisible({ timeout: 3_000 });
  await expect(
    review.getByRole('button', { name: '완료', exact: true }),
  ).toBeVisible();
  const retry = review.getByRole('button', { name: '다시 하기' });
  await expect(retry).toBeVisible();
  await review.getByRole('button', { name: '목소리 재생' }).click();
  await expect(review.getByRole('button', { name: '재생 정지' })).toBeVisible();
  await retry.click();
  await expect(capture.getByText('00:00')).toBeVisible();
});

test('확인 후 방금 녹음한 소리를 재생하고, 다시 하기로 새로 녹음한다', async ({
  page,
}) => {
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
  expect((await enterWaitingRoom(page, 'interviewee'))?.status()).toBe(200);
  const capture = micTestDialog(page);
  const review = voiceReviewDialog(page);
  await capture.getByText('듣고 있어요').click();
  await expect(capture.getByText('00:01')).toBeVisible();
  const clipRequest = page.waitForRequest((request) =>
    request.url().startsWith('blob:'),
  );
  await capture.getByRole('button', { name: '완료', exact: true }).click();
  await expect(review.getByRole('checkbox')).not.toBeChecked();
  const url = (await clipRequest).url();

  // 브라우저가 재생하는 파일을 디코딩해, 가짜 마이크에서 보낸 소리가 실제로 담겼는지 확인한다.
  const hasSignal = await page.evaluate(async (url) => {
    const context = new AudioContext();
    try {
      const bytes = await (await fetch(url)).arrayBuffer();
      const decoded = await context.decodeAudioData(bytes);
      return decoded.getChannelData(0).some((value) => Math.abs(value) > 0.1);
    } finally {
      await context.close();
    }
  }, url);
  expect(hasSignal).toBe(true);

  const play = review.getByRole('button', { name: '목소리 재생' });
  await play.click();
  await expect(review.getByRole('button', { name: '재생 정지' })).toBeVisible();
  await expect(review.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '100',
  );
  await play.click();
  await review.getByRole('button', { name: '재생 정지' }).click();
  await expect(review.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '0',
  );

  await review.getByRole('button', { name: '다시 하기' }).click();
  await expect(capture.getByText('듣고 있어요')).toBeVisible();
  await expect(capture.getByText('00:01')).toBeVisible();
  const nextClip = page.waitForRequest((request) =>
    request.url().startsWith('blob:'),
  );
  await capture.getByRole('button', { name: '완료', exact: true }).click();
  expect((await nextClip).url()).not.toBe(url);
  await review.getByRole('button', { name: '완료', exact: true }).click();
  await expect(review).toBeHidden();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '마이크', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  expect(issues).toEqual([]);
});

test('녹음이 지원되지 않으면 다시 하기로 다시 시도하거나 완료로 넘어갈 수 있다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await page.addInitScript(() =>
    Object.defineProperty(window, 'MediaRecorder', { value: undefined }),
  );
  await enterWaitingRoom(page, 'interviewee');
  const capture = micTestDialog(page);
  await expect(capture.getByText('녹음하지 못했어요')).toBeVisible();
  await capture.getByRole('button', { name: '다시 하기' }).click();
  // 시안에 없는 '대기실로' 버튼 대신 시안의 '완료'로 넘어간다.
  await expect(capture.getByRole('button', { name: '대기실로' })).toHaveCount(
    0,
  );
  await capture.getByRole('button', { name: '완료', exact: true }).click();
  await expect(capture).toBeHidden();
});
