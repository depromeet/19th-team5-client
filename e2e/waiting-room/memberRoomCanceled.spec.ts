import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

async function setupRoom(page: Page) {
  await mockRoomAccess(page);
  await disableWebGL(page);
  await installFakeMicrophone(page);
  for (const endpoint of ['cover-letters', 'experiences', 'portfolios'])
    await page.route(`**/members/me/${endpoint}`, (route) =>
      route.fulfill({ json: { items: [] } }),
    );
  const sent: string[] = [];
  let setStage = (_stage: string, _cancelReason?: string) => {};
  let disconnect = () => {};
  let joins = 0;
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    setStage = (stage, cancelReason) =>
      send('interview.state', {
        stage,
        seatedParticipantIds:
          stage === 'WAITING' || cancelReason === 'INSUFFICIENT_PARTICIPANTS'
            ? null
            : [],
        cancelReason,
      });
    disconnect = () => ws.close({ code: 1013 });
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type !== 'room.join') return;
      joins++;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            role: 'INTERVIEWEE',
            nickname: '회원 면접자',
            avatar: '2',
            state: 'CONNECTED',
          },
        ],
      });
      setStage('WAITING');
    });
  });
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  return {
    sent,
    setStage: (stage: string, reason?: string) => setStage(stage, reason),
    disconnect: () => disconnect(),
    joins: () => joins,
  };
}

const microphoneState = (page: Page) =>
  page.evaluate(() => {
    const track: MediaStreamTrack = Reflect.get(window, '__fakeMicTrack');
    return track?.readyState;
  });

test('인원 미달 취소 시 김대리 연습을 닫고 로컬 마이크를 해제하며 재연결하지 않는다', async ({
  page,
}) => {
  const room = await setupRoom(page);
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await page.getByRole('button', { name: '연습하기', exact: true }).click();
  await expect(page.getByText('남은 연습 시간')).toBeVisible();
  room.setStage('CANCELED', 'INSUFFICIENT_PARTICIPANTS');
  await expect(
    page.getByRole('heading', { name: '면접이 취소되었어요' }),
  ).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(
    '참여 인원이 부족해 면접을 진행할 수 없어요.',
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '마이크', exact: true }),
  ).toHaveCount(0);
  await expect.poll(() => microphoneState(page)).toBe('ended');
  expect(room.sent).not.toContain('voice.join');
  room.disconnect();
  await page.waitForTimeout(1500);
  expect(room.joins()).toBe(1);
  await expect(
    page.getByRole('heading', { name: '면접이 취소되었어요' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '다시 연결' })).toHaveCount(0);
  await page.getByRole('link', { name: '내 예약으로 나가기' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
});

test('진행 중 역할 인원이 사라지면 취소 안내를 표시하고 참여한 방 음성을 종료한다', async ({
  page,
}) => {
  const room = await setupRoom(page);
  room.setStage('SEATING');
  await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
  await page.getByRole('button', { name: '마이크', exact: true }).click();
  await expect.poll(() => room.sent).toContain('voice.join');
  await expect.poll(() => microphoneState(page)).toBe('live');
  room.setStage('INTERVIEWING');
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeVisible();
  room.setStage('CANCELED', 'ROLE_EMPTY');
  await expect(page.getByRole('status')).toHaveText(
    '참가자 이탈로 면접을 더 진행할 수 없어요.',
  );
  await expect.poll(() => microphoneState(page)).toBe('ended');
  await expect.poll(() => room.sent).toContain('voice.leave');
});

test('취소 사유가 생략되면 예약 상태 확인 안내를 표시한다', async ({
  page,
}) => {
  const room = await setupRoom(page);
  room.setStage('CANCELED');
  await expect(page.getByRole('status')).toHaveText(
    '면접을 진행할 수 없어요. 내 예약에서 상태를 확인해 주세요.',
  );
  await expect(
    page.getByRole('link', { name: '내 예약으로 나가기' }),
  ).toBeVisible();
});

test('정상 종료에도 방 음성 연결을 정리한다', async ({ page }) => {
  const room = await setupRoom(page);
  room.setStage('SEATING');
  await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
  await page.getByRole('button', { name: '마이크', exact: true }).click();
  await expect.poll(() => room.sent).toContain('voice.join');
  room.setStage('FINISHED');
  await expect(page.getByRole('heading', { name: '면접 종료' })).toBeVisible();
  await expect.poll(() => microphoneState(page)).toBe('ended');
  await expect.poll(() => room.sent).toContain('voice.leave');
  await expect(page.getByRole('region', { name: '면접 음성' })).toHaveCount(0);
});
