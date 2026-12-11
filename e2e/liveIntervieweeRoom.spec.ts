import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

type Send = (type: string, payload: object) => void;

const self = {
  participantId: 'self',
  nickname: '차분한 수달',
  avatar: '1',
  role: 'INTERVIEWEE',
  ready: true,
  state: 'CONNECTED',
};
const others = [
  {
    participantId: 'other',
    nickname: '조용한 고래',
    avatar: '2',
    role: 'INTERVIEWEE',
    ready: true,
    state: 'RECONNECTING',
  },
  {
    participantId: 'interviewer',
    nickname: '단단한 곰',
    avatar: '1',
    role: 'INTERVIEWER',
    ready: true,
    state: 'CONNECTED',
  },
];

/** 서버 시각 기준으로 남은 시간을 실어 면접 단계를 보낸다. */
function sendStage(send: Send, stage: string, extra: object = {}) {
  const now = Date.now();
  send('interview.state', {
    stage,
    seatedParticipantIds: [],
    serverTime: new Date(now).toISOString(),
    stageEndTime: new Date(now + 30 * 60_000).toISOString(),
    ...extra,
  });
}

/** 면접자로 면접방에 들어와 착석 단계를 받는다. 서버로 보낸 메시지와 서버 역할을 돌려준다. */
async function enterSeating(page: Page) {
  // GPU가 있는 기기에서도 3D 대신 대체 화면을 띄워, 내 자리 앞에 선 채로 시작한다.
  await disableWebGL(page);
  await mockRoomAccess(page);
  // 면접이 끝나 로비로 가면 내 예약을 불러온다.
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  const received: string[] = [];
  let send: Send = () => {};
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    send = (type, payload) => ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      received.push(type);
      if (type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', { participants: [self, ...others] });
      sendStage(send, 'SEATING');
    });
  });
  await page.goto('/interviews/31/waiting-room');
  await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  return {
    received,
    server: { send: (...args: Parameters<Send>) => send(...args) },
  };
}

test('면접자는 자리에 앉아 질문을 받고, 면접이 끝나면 로비로 돌아간다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (
      ['error', 'warning'].includes(msg.type()) &&
      !/WebGL|THREE\./i.test(msg.text())
    )
      errors.push(msg.text());
  });
  const { received, server } = await enterSeating(page);

  await expect(page.getByRole('region', { name: '3D 면접장' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: '차분한 수달로 면접에 참여합니다' }),
  ).toBeVisible();
  // 착석 단계에서는 남은 시간을 보여주지 않는다.
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(
    page.getByText('마이크 버튼을 누르면 음성에 참여해요.'),
  ).toBeVisible();

  // 3D를 쓸 수 없는 환경에서는 내 자리 앞에 있는 것으로 보고 바로 앉을 수 있다.
  await page.getByRole('button', { name: '앉기' }).click();
  await expect.poll(() => received).toContain('interview.sit');
  sendStage(server.send, 'INTERVIEWING', { seatedParticipantIds: ['self'] });

  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  await expect(page.getByRole('button', { name: '앉기' })).toHaveCount(0);
  await expect(page.getByRole('timer', { name: '남은 시간' })).toHaveText(
    /남은 시간\s*(30:0\d|29:5\d)/,
  );
  // 직접 앉았으니 자동 착석 안내는 없다.
  await expect(page.getByText('시간이 지나 자동으로 앉았어요.')).toHaveCount(0);

  const panel = page.getByRole('region', { name: '참가자' });
  await expect(panel).toContainText('3 / 4');
  await expect(panel.getByRole('listitem')).toHaveText([
    /차분한 수달 \(나\)\s*면접자/,
    /조용한 고래\s*면접자 · 재접속 중/,
    /단단한 곰\s*면접관/,
  ]);
  // 음성에 참여하지 않은 나는 마이크 꺼짐, 음소거 상태를 알려 오지 않은 다른 사람은 아이콘이 없다.
  await expect(
    panel.getByRole('img', { name: /^마이크/ }),
  ).toHaveAccessibleName('마이크 꺼짐');

  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
    currentQuestion: { targetParticipantId: 'self', text: '첫 번째 질문' },
  });
  await expect(
    page.getByRole('heading', { name: '첫 번째 질문' }),
  ).toBeVisible();
  await expect(page.getByText('면접관나에게')).toBeVisible();

  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
    currentQuestion: { targetParticipantId: 'other', text: '두 번째 질문' },
  });
  await expect(
    page.getByRole('heading', { name: '두 번째 질문' }),
  ).toBeVisible();
  await expect(page.getByText('면접관조용한 고래에게')).toBeVisible();

  sendStage(server.send, 'FINISHED');
  const dialog = page.getByRole('dialog', { name: '수고했어요, 면접 끝!' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('region', { name: '3D 면접장' })).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: '면접관 평가하기' }),
  ).toHaveCount(0);
  await dialog.getByRole('button', { name: '로비로 돌아가기' }).click();
  await expect(page).toHaveURL('/lobby');
  await expect.poll(() => received).toContain('room.leave');
  expect(errors).toEqual([]);
});

test('앉기를 누르지 않았는데 면접이 시작되면 자동으로 앉았다고 알린다', async ({
  page,
}) => {
  const { received, server } = await enterSeating(page);
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();

  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
  });
  await expect(
    page.getByRole('status').filter({
      hasText: '시간이 지나 자동으로 앉았어요.',
    }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '앉기' })).toHaveCount(0);
  expect(received).not.toContain('interview.sit');
});

test('마이크 버튼으로 음성에 참여하고, 권한이 없으면 안내한다', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        throw new DOMException('denied', 'NotAllowedError');
      },
    }),
  );
  const { received } = await enterSeating(page);
  const mic = page.getByRole('button', { name: '마이크' });
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await mic.click();
  await expect(
    page.getByText('브라우저에서 마이크 사용을 허용해 주세요.'),
  ).toBeVisible();
  // 면접자 화면에는 마이크 버튼 하나만 두고, 따로 있던 음성 버튼은 보여주지 않는다.
  for (const name of ['음성 참여', '음소거', '음성 나가기', '음성 다시 연결'])
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(
      0,
    );
  expect(received).not.toContain('voice.join');
});
