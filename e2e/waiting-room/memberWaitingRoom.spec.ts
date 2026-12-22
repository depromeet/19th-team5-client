import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

/** 대기 중인 면접방에 함께 있는 면접관과 면접자 */
const participants = [
  {
    participantId: 'interviewer',
    nickname: 'Interviewer',
    avatar: '1',
    role: 'INTERVIEWER',
    state: 'CONNECTED',
  },
  {
    participantId: 'candidate',
    nickname: 'Candidate',
    avatar: '2',
    role: 'INTERVIEWEE',
    state: 'CONNECTED',
  },
];

/** WebGL2를 끄면 3D 대기실 대신 보이는 대체 화면 문구. 장면마다 다르다. */
const interviewerScene = '3D 면접관 대기실을 표시할 수 없어요';
const candidateScene = '3D 대기실을 표시할 수 없어요';

/** 실시간 서버 대신, 대기실에 들어오면 participantId로 입장시키고 대기 중 상태를 보낸다. */
async function joinWaitingRoomAs(page: Page, participantId: string) {
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      send('room.joined', { participantId });
      send('room.participants', { participants });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
}

test('실시간 대기실도 면접관에게는 면접관 대기실을, 면접자에게는 면접자 대기실을 보여준다', async ({
  browser,
  baseURL,
}) => {
  for (const [participantId, scene, otherScene] of [
    ['interviewer', interviewerScene, candidateScene],
    ['candidate', candidateScene, interviewerScene],
  ] as const) {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning')
          errors.push(message.text());
      });
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(String(response.status()));
      });
      await disableWebGL(page);
      await mockRoomAccess(page);
      await joinWaitingRoomAs(page, participantId);
      await installFakeMicrophone(page);
      expect((await page.goto('/interviews/31/waiting-room'))?.status()).toBe(
        200,
      );
      await passMicTest(page);

      await expect(
        page.getByRole('heading', { name: '대기 중' }),
      ).toBeVisible();
      const panel = page.getByRole('region', { name: '참가자' });
      // 참가자 목록에는 다른 역할도 함께 보이고, 나는 맨 앞에 있다.
      await expect(panel.getByRole('listitem')).toHaveText(
        participantId === 'interviewer'
          ? [/^Interviewer \(나\)/, /^Candidate/]
          : [/^Candidate \(나\)/, /^Interviewer/],
      );
      await expect(
        page.getByRole('button', { name: '마이크', exact: true }),
      ).toBeVisible();
      await expect(page.getByText(scene, { exact: true })).toBeVisible();
      await expect(page.getByText(otherScene, { exact: true })).toHaveCount(0);
      // 작은 화면에서도 하단 마이크 버튼과 우측 서류 버튼이 서로를 가리지 않아야 한다.
      await page.setViewportSize({ width: 360, height: 780 });
      const mic = page.getByRole('button', { name: '마이크', exact: true });
      const documents = page.getByRole('button', {
        name:
          participantId === 'interviewer'
            ? '내 사전 질문 펼치기'
            : '내 자소서 펼치기',
      });
      const [micBox, documentsBox] = await Promise.all([
        mic.boundingBox(),
        documents.boundingBox(),
      ]);
      if (!micBox || !documentsBox)
        throw new Error('대기실 버튼이 보이지 않아요.');
      expect(micBox.x + micBox.width).toBeLessThanOrEqual(documentsBox.x);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  }
});
