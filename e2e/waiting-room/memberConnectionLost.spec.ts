import { expect, type Page, type WebSocketRoute } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

/** 첫 연결은 바로 입장시키고, 끊긴 뒤의 연결은 rejoin()을 부를 때까지 응답을 미룬다. */
async function openWaitingRoom(page: Page) {
  const sockets: WebSocketRoute[] = [];
  let pendingJoin: (() => void) | undefined;
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    sockets.push(ws);
    const isFirst = sockets.length === 1;
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    const join = () => {
      send('room.joined', { participantId: 'self' });
      const participants = [
        {
          participantId: 'self',
          nickname: '회원',
          role: 'INTERVIEWEE',
          avatar: '1',
          state: 'CONNECTED',
        },
      ];
      if (!isFirst) {
        participants.push({
          participantId: 'new-participant',
          nickname: '새 참가자',
          role: 'INTERVIEWEE',
          avatar: '2',
          state: 'CONNECTED',
        });
      }
      send('room.participants', { participants });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    };
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      if (isFirst) join();
      else pendingJoin = join;
    });
  });
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  return {
    /** 서버 쪽에서 연결을 끊는다(유예 대상이라 다시 연결한다). */
    drop: () => sockets[0]?.close({ code: 1011 }),
    /** 다시 맺은 연결을 입장시킨다. */
    rejoin: async () => {
      await expect.poll(() => pendingJoin).toBeDefined();
      pendingJoin?.();
    },
  };
}

const lostDialog = (page: Page) =>
  page.getByRole('dialog', { name: '앗, 연결이 끊겼어요' });

test('출석한 대기실에서는 타이머 없이 면접 시작 전 재연결을 안내하고 다시 연결하면 그대로 이어간다', async ({
  page,
}) => {
  const room = await openWaitingRoom(page);
  await page.getByRole('button', { name: '마이크', exact: true }).click();
  await expect(page.getByText('마이크 켜짐')).toBeVisible();

  await room.drop();
  const dialog = lostDialog(page);
  await expect(dialog.locator('p')).toHaveText(
    '연결이 끊겼어도 아직 괜찮아요! 면접이 시작되기 전까지 다시 연결되면 정상적으로 참여할 수 있어요.',
    { useInnerText: true },
  );
  await expect(dialog).not.toContainText('중도포기');
  await expect(dialog.getByRole('timer')).toHaveCount(0);
  await expect(dialog.getByRole('button')).toHaveText([
    '면접 취소',
    '다시 연결하기',
  ]);
  await expect(dialog.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: '면접 취소' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    dialog.getByRole('button', { name: '다시 연결하기' }),
  ).toBeFocused();
  // 끊긴 동안에도 대기실 화면이 남아 있다.
  const participants = page
    .locator('section[aria-labelledby]')
    .filter({ hasText: '참가자' });
  const self = participants.getByText('회원 (나)', { exact: true });
  const newParticipant = participants.getByText('새 참가자', { exact: true });
  await expect(self).toBeVisible();
  await expect(newParticipant).toHaveCount(0);

  await dialog.getByRole('button', { name: '다시 연결하기' }).click();
  await expect(dialog).toBeVisible();
  await expect(page.getByText('마이크 켜짐')).toBeVisible();

  await room.rejoin();
  await expect(dialog).toBeHidden();
  // 재입장 완료 응답을 받은 뒤의 참가자 목록이 반영될 때까지 기다린다.
  await expect(newParticipant).toBeVisible();
  await expect(self).toBeVisible();
  // 마이크 체크를 다시 하지 않고, 켜 둔 마이크도 그대로다.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('마이크 켜짐')).toBeVisible();
});

test('대기실 연결이 끊긴 안내에서 면접 취소를 누르면 로비로 간다', async ({
  page,
}) => {
  const room = await openWaitingRoom(page);
  await room.drop();
  await expect(lostDialog(page)).toBeVisible();
  // 로비에서 부르는 API는 이 테스트의 관심사가 아니라 빈 응답으로 둔다.
  await page.route('**/api/v1/**', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await lostDialog(page).getByRole('button', { name: '면접 취소' }).click();
  await expect(page).toHaveURL(/\/lobby$/);
});
