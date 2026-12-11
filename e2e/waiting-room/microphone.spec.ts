import { expect, test } from '@playwright/test';
import {
  installFakeMicrophone,
  setFakeMicLevel,
  setFakeMicMode,
} from '../support/fakeMicrophone.ts';
import {
  enterWaitingRoom,
  finishMicTest,
  micTestDialog,
} from '../support/waitingRoom.ts';

test('마이크 권한이 꺼져 있으면 안내하고, 권한을 켠 뒤 다시 확인한다', async ({
  page,
}) => {
  await installFakeMicrophone(page, 'denied');
  await enterWaitingRoom(page, 'interviewee');

  const permission = page.getByRole('dialog', {
    name: '마이크 권한이 꺼져 있어요',
  });
  await expect(permission).toBeVisible();

  await setFakeMicMode(page, 'granted');
  await permission.getByRole('button', { name: '다시 확인하기' }).click();
  await expect(permission).toBeHidden();
  await expect(micTestDialog(page).getByText('듣고 있어요')).toBeVisible();
});

test('연결된 마이크가 없으면 완료를 누를 수 없다', async ({ page }) => {
  await installFakeMicrophone(page, 'missing');
  await enterWaitingRoom(page, 'interviewee');

  const micTest = micTestDialog(page);
  await expect(micTest.getByText('연결된 마이크가 없어요')).toBeVisible();
  await expect(
    micTest.getByText('마이크를 연결하면 자동으로 인식돼요'),
  ).toBeVisible();
  await expect(micTest.getByRole('button', { name: '완료' })).toBeDisabled();
});

test('마이크가 연결됐지만 무음이면 경고하고 소리가 들어오면 기본 안내로 돌아간다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await page.goto('/interviews/ui-preview/waiting-room');
  const micTest = micTestDialog(page);
  const normal = micTest.getByText('말이 끝나면 내 목소리를 들어볼 수 있어요');
  const quiet = micTest.getByText(
    '목소리가 잘 안 들려요. 마이크 연결과 소리 크기를 확인해 주세요',
  );
  await micTest.getByText('듣고 있어요').click();
  await setFakeMicLevel(page, 0);
  await expect(normal).toBeVisible();
  await expect(quiet).toBeVisible({ timeout: 9_500 });
  await setFakeMicLevel(page, 0.8);
  await expect(normal).toBeVisible();
  await expect(quiet).toBeHidden();
});

test('마이크 테스트의 파형은 목소리 크기에 따라 높아지고 낮아진다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');

  const micTest = micTestDialog(page);
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  const canvas = micTest.locator('[part="canvases"] canvas').first();
  await expect(canvas).toBeVisible();
  // 파형이 칠해진 줄 수로 막대 높이를 잰다. 파형은 16px 높이라 음량 차이를 크게 둔다.
  const paintedHeight = () =>
    canvas.evaluate((element: HTMLCanvasElement) => {
      const { width, height } = element;
      const copy = new OffscreenCanvas(width, height);
      const ctx = copy.getContext('2d');
      if (!ctx) throw new Error('파형을 읽을 수 없습니다.');
      ctx.drawImage(element, 0, 0);
      const { data } = ctx.getImageData(0, 0, width, height);
      let rows = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 3] > 0) {
            rows++;
            break;
          }
        }
      }
      return rows;
    });

  await expect.poll(paintedHeight).toBeGreaterThan(0);
  const silence = await paintedHeight();
  await setFakeMicLevel(page, 0.2);
  await expect.poll(paintedHeight).toBeGreaterThan(silence);
  const quiet = await paintedHeight();
  await setFakeMicLevel(page, 0.9);
  await expect.poll(paintedHeight).toBeGreaterThan(quiet);
  const loud = await paintedHeight();
  await setFakeMicLevel(page, 0.5);
  await expect.poll(paintedHeight).toBeLessThan(loud);
  expect(await paintedHeight()).toBeGreaterThan(quiet);
  await setFakeMicLevel(page, 0);
  await expect.poll(paintedHeight).toBe(silence);
});

test('마이크 테스트에서 입력 장치를 고른다', async ({ page }) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');

  const micTest = micTestDialog(page);
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: /입력 장치/ }).click();
  const devices = micTest.getByRole('listbox', { name: '입력 장치' });
  await devices.getByRole('option', { name: 'AirPods Pro' }).click();

  await expect(devices).toBeHidden();
  await expect(
    micTest.getByRole('button', { name: /AirPods Pro/ }),
  ).toBeVisible();
});

test('하단 독에서 마이크를 끄고, 연결이 끊기면 안내한다', async ({
  page,
  context,
}) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');
  await finishMicTest(page);

  // 마이크 테스트를 마쳐도 마이크는 꺼진 채로 시작한다.
  const mic = page.getByRole('button', { name: '마이크', exact: true });
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('마이크 꺼짐')).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');

  await context.setOffline(true);
  const connectionLost = page.getByRole('dialog', {
    name: '앗, 연결이 끊겼어요',
  });
  await expect(connectionLost).toBeVisible();
  await context.setOffline(false);
  await expect(connectionLost).toBeHidden();
});
