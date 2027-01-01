import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { micTestDialog } from '../support/waitingRoom.ts';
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

test('대기실에서 앱 이동은 나가기 창으로 확인하고 새로고침은 기본 경고로 막는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await joinWaitingRoomAs(page, 'candidate');
  await installFakeMicrophone(page);
  const startsAt = new Date(Date.now() + 600_000).toISOString();
  let opened = false;
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 31,
            role: 'INTERVIEWEE',
            status: 'RESERVED',
            waitingRoomOpensAt: opened
              ? new Date(Date.now() - 1000).toISOString()
              : startsAt,
            room: { id: 31, title: 'Interview', startsAt, endsAt: startsAt },
          },
        ],
      },
    }),
  );
  await page.goto('/lobby');
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await page.getByRole('button', { name: '예약 상세보기' }).click();
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  opened = true;
  await page.getByRole('link', { name: '내 질문 보관함' }).click();
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '마이크', exact: true }).click();
  const micOn = page.getByText('마이크 켜짐', { exact: true });
  await expect(micOn).toBeVisible();

  await expect(page.getByRole('link')).toHaveCount(0);
  const confirm = page.getByRole('dialog', { name: '면접을 나갈까요?' });
  await page.goBack();
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: '계속하기' }).click();
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await expect(micOn).toBeVisible();

  const reloadDialog = page.waitForEvent('dialog');
  await page.evaluate(() => window.setTimeout(() => location.reload(), 0));
  const dialog = await reloadDialog;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
  await expect(micOn).toBeVisible();

  await page.getByRole('button', { name: '면접 나가기' }).click();
  await confirm.getByRole('button', { name: '나가기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await page.goBack();
  const micTest = micTestDialog(page);
  await expect(micTest).toBeVisible();
  await page.goForward();
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: '계속하기' }).click();
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  await expect(micTest).toBeVisible();
  await page.goForward();
  await confirm.getByRole('button', { name: '나가기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
});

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
      await expect(
        page.getByText('대기실에서는 서로의 목소리가 들리지 않아요.'),
      ).toHaveCount(0);
      await expect(page.getByText(scene, { exact: true })).toBeVisible();
      await expect(page.getByText(otherScene, { exact: true })).toHaveCount(0);
      if (participantId === 'interviewer') {
        await expect(page.getByRole('button', { name: /김대리/ })).toHaveCount(
          0,
        );
        await page.keyboard.press('Space');
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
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
