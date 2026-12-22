import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import {
  type FakeMicMode,
  installFakeMicrophone,
  setFakeMicMode,
} from '../support/fakeMicrophone.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
import { micTestDialog, voiceReviewDialog } from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

async function openWaitingRoom(page: Page, mic: FakeMicMode) {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page, mic);
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: '회원 면접자',
            role: 'INTERVIEWEE',
            avatar: '1',
            state: 'CONNECTED',
          },
        ],
      });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
  await page.goto('/interviews/31/waiting-room');
}

test('마이크 체크는 건너뛸 수 없고, 완료로 녹음을 끝낸 뒤 다시 하거나 완료한다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) errors.push(msg.text());
  });
  await openWaitingRoom(page, 'granted');
  const micTest = micTestDialog(page);
  await expect(
    micTest.getByRole('button', { name: '마이크 테스트 시작' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '나중에 하기' })).toHaveCount(
    0,
  );
  // Esc로도 닫히지 않는다.
  await page.keyboard.press('Escape');
  await expect(micTest).toBeVisible();

  await micTest.getByRole('button', { name: '마이크 테스트 시작' }).click();
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await expect(page.getByRole('button', { name: '나중에 하기' })).toHaveCount(
    0,
  );
  await micTest.getByRole('button', { name: '완료', exact: true }).click();

  const review = voiceReviewDialog(page);
  await expect(
    review.getByRole('button', { name: '목소리 재생' }),
  ).toBeVisible();
  await review.getByRole('button', { name: '다시 하기' }).click();
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: '완료', exact: true }).click();
  await review.getByRole('button', { name: '완료', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('연결된 마이크가 없으면 완료를 막고, 마이크를 연결하면 자동으로 다시 듣는다', async ({
  page,
}) => {
  await openWaitingRoom(page, 'missing');
  const micTest = micTestDialog(page);
  await micTest.getByRole('button', { name: '마이크 테스트 시작' }).click();
  await expect(micTest.getByText('연결된 마이크가 없어요')).toBeVisible();
  await expect(
    micTest.getByText('마이크를 연결하면 자동으로 인식돼요'),
  ).toBeVisible();
  const complete = micTest.getByRole('button', { name: '완료', exact: true });
  await expect(complete).toBeDisabled();

  await setFakeMicMode(page, 'granted');
  await page.evaluate(() =>
    navigator.mediaDevices.dispatchEvent(new Event('devicechange')),
  );
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await expect(micTest.getByText('연결된 마이크가 없어요')).toHaveCount(0);
  await expect(complete).toBeEnabled();
});
