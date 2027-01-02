import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import {
  mockReservationSeats,
  mockRoomAccess,
  passMicTest,
} from './support/memberRoom.ts';
import { micTestDialog } from './support/waitingRoom.ts';
import { disableWebGL } from './support/webgl.ts';

type Send = (type: string, payload: object) => void;

const self = {
  participantId: 'self',
  nickname: '차분한 수달',
  avatar: '1',
  role: 'INTERVIEWEE',
  state: 'CONNECTED',
};
const others = [
  {
    participantId: 'other',
    nickname: '조용한 고래',
    avatar: '2',
    role: 'INTERVIEWEE',
    state: 'RECONNECTING',
  },
  {
    participantId: 'interviewer',
    nickname: '단단한 곰',
    avatar: '1',
    role: 'INTERVIEWER',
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
    stageStartTime: new Date(now).toISOString(),
    stageEndTime: new Date(now + 30 * 60_000).toISOString(),
    ...extra,
  });
}

/** 운영자가 시작한 자유방(RSV-12)의 내 예약. 자유방은 `startsAt`이 없다. */
const onDemandReservation = {
  id: 701,
  role: 'INTERVIEWEE',
  status: 'ATTENDED',
  cancelableUntil: null,
  waitingRoomOpensAt: '2026-12-27T00:00:00Z',
  room: {
    id: 31,
    title: '자유방',
    scheduleType: 'ON_DEMAND',
    status: 'IN_PROGRESS',
    startsAt: null,
    endsAt: null,
    intervieweeSeats: { total: 2, remaining: 0 },
    interviewerSeats: { total: 2, remaining: 0 },
  },
};

/** 면접자로 면접방에 들어와 착석 단계를 받는다. 서버로 보낸 메시지와 서버 역할을 돌려준다. */
async function enterSeating(
  page: Page,
  {
    reservations,
    refuseRejoin = false,
    beforeEnter,
  }: {
    /** 페이지를 열기 직전에 할 일. 가짜 마이크나 서류 응답을 여기서 준비한다. */
    beforeEnter?: () => Promise<void>;
    /** 없으면 정원 2:2인 정규방 출석 예약을 쓴다. */
    reservations?: object[];
    /** 두 번째 연결부터는 입장시키지 않고 곧바로 끊어, 다시 연결하는 동안의 화면을 본다. */
    refuseRejoin?: boolean;
  } = {},
) {
  // GPU가 있는 기기에서도 3D 대신 대체 화면을 띄워, 내 자리 앞에 선 채로 시작한다.
  await disableWebGL(page);
  await mockRoomAccess(page);
  // 방 종류와 정원은 내 예약으로 알고, 면접이 끝나 로비로 가면 내 예약을 다시 불러온다.
  if (reservations)
    await page.route('**/api/v1/reservations', (route) =>
      route.fulfill({ json: { items: reservations } }),
    );
  else await mockReservationSeats(page, 2, 2);
  let connections = 0;
  let close: (code: number) => void = () => {};
  const received: string[] = [];
  const messages: { type: string; payload?: unknown }[] = [];
  let send: Send = () => {};
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const isFirst = ++connections === 1;
    send = (type, payload) => ws.send(JSON.stringify({ type, payload }));
    close = (code) => ws.close({ code });
    ws.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      const { type } = message;
      received.push(type);
      messages.push(message);
      if (type !== 'room.join') return;
      if (!isFirst && refuseRejoin) return ws.close({ code: 4000 });
      send('room.joined', { participantId: 'self' });
      send('room.participants', { participants: [self, ...others] });
      sendStage(send, 'SEATING');
    });
  });
  await beforeEnter?.();
  await page.goto('/interviews/31/waiting-room');
  if (!beforeEnter)
    await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  return {
    received,
    messages,
    connections: () => connections,
    server: {
      send: (...args: Parameters<Send>) => send(...args),
      close: (code: number) => close(code),
    },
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
    page
      .getByRole('status')
      .filter({ hasText: '차분한 수달님으로 면접에 참여합니다' }),
  ).toBeVisible();
  // 착석 단계부터 면접이 끝날 때까지(착석 시작 + 30분) 남은 시간을 보여준다.
  await expect(page.getByRole('timer', { name: '남은 시간' })).toHaveText(
    /남은 시간\s*(30:00|29:5\d)/,
  );
  // 답변 완료 기능은 없다(디자인·서버 합의).
  await expect(page.getByRole('button', { name: '답변 완료' })).toHaveCount(0);
  // 음성에는 바로 참여하므로 참여 안내는 없다.
  await expect(
    page.getByText('마이크 버튼을 누르면 음성에 참여해요.'),
  ).toHaveCount(0);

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
  await expect(page.getByText('1분이 지나 자동으로 앉았어요.')).toHaveCount(0);

  const panel = page.getByRole('region', { name: '참가자' });
  await expect(panel).toContainText('3 / 4');
  await expect(panel.getByRole('listitem')).toHaveText([
    /차분한 수달 \(나\)\s*면접자/,
    /조용한 고래\s*면접자 · 재접속 중/,
    /단단한 곰\s*면접관/,
  ]);
  // 마이크를 끈 채로 시작한 나는 마이크 꺼짐, 음성이 오지 않고 음소거도 알려 오지 않은 다른 사람은 아이콘이 없다.
  await expect(
    panel.getByRole('img', { name: /^마이크/ }),
  ).toHaveAccessibleName('마이크 꺼짐');

  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
    currentQuestion: {
      targetParticipantId: 'self',
      interviewerParticipantId: 'interviewer',
      text: '첫 번째 질문',
    },
  });
  await expect(
    page.getByRole('heading', { name: '첫 번째 질문' }),
  ).toBeVisible();
  await expect(page.getByText('면접관 단단한 곰나에게 질문')).toBeVisible();

  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
    currentQuestion: {
      targetParticipantId: 'other',
      interviewerParticipantId: 'interviewer',
      text: '두 번째 질문',
    },
  });
  await expect(
    page.getByRole('heading', { name: '두 번째 질문' }),
  ).toBeVisible();
  await expect(
    page.getByText('면접관 단단한 곰면접자 조용한 고래에게 질문'),
  ).toBeVisible();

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
    autoSeated: true,
  });
  await expect(
    page.getByRole('status').filter({
      hasText: '1분이 지나 자동으로 앉았어요.',
    }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '앉기' })).toHaveCount(0);
  expect(received).not.toContain('interview.sit');
});

test('질문 카드는 받은 뒤 3초에 사라지고 같은 질문 상태를 다시 받아도 유지 시간이 늘어나지 않는다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type()))
      errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(String(response.status()));
  });
  await page.clock.install();
  const { server } = await enterSeating(page);
  await page.clock.pauseAt(new Date(Date.now() + 1000));

  const currentQuestion = {
    targetParticipantId: 'self',
    interviewerParticipantId: 'interviewer',
    text: '지원 동기를 알려주세요.',
    askTime: new Date().toISOString(),
  };
  const question = page.getByRole('heading', { name: currentQuestion.text });
  sendStage(server.send, 'INTERVIEWING', { currentQuestion });
  await expect(question).toBeVisible();

  await page.clock.fastForward(2000);
  const serverTime = new Date();
  const updatedStage = {
    serverTime: serverTime.toISOString(),
    stageEndTime: new Date(serverTime.getTime() + 20 * 60_000).toISOString(),
    currentQuestion,
  };
  sendStage(server.send, 'INTERVIEWING', updatedStage);
  await expect(page.getByRole('timer', { name: '남은 시간' })).toHaveText(
    /남은 시간\s*20:00/,
  );
  await page.clock.fastForward(999);
  await expect(question).toBeVisible();
  await page.clock.fastForward(1);
  await expect(question).toHaveCount(0);

  sendStage(server.send, 'INTERVIEWING', {
    currentQuestion: {
      ...currentQuestion,
      askTime: new Date(serverTime.getTime() + 1000).toISOString(),
    },
  });
  await expect(question).toBeVisible();
  await page.clock.fastForward(3000);
  await expect(question).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('다른 면접자들이 모두 앉아 면접이 시작되면 자동 착석 안내를 띄우지 않는다', async ({
  page,
}) => {
  const { server } = await enterSeating(page);
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();
  // 서버가 앉혔다고 알리지 않았으면 안내하지 않는다.
  sendStage(server.send, 'INTERVIEWING', {
    seatedParticipantIds: ['self', 'other'],
    autoSeated: false,
  });
  await expect(page.getByRole('button', { name: '앉기' })).toHaveCount(0);
  await expect(page.getByText('1분이 지나 자동으로 앉았어요.')).toHaveCount(0);
});

test('착석 단계가 되면 마이크를 끈 채로 음성에 참여한다', async ({ page }) => {
  await installFakeMicrophone(page);
  const { messages } = await enterSeating(page);
  await expect
    .poll(() => messages.map(({ type }) => type))
    .toContain('voice.join');
  await expect
    .poll(() => messages.find(({ type }) => type === 'voice.setMuted'))
    .toEqual({ type: 'voice.setMuted', payload: { muted: true } });
  await expect(page.getByRole('button', { name: '마이크' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('마이크 권한이 없으면 안내하고, 마이크 버튼으로 다시 시도한다', async ({
  page,
}) => {
  let requests = 0;
  await page.exposeFunction('countMicRequest', () => {
    requests += 1;
  });
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        await Reflect.get(window, 'countMicRequest')();
        throw new DOMException('denied', 'NotAllowedError');
      },
    }),
  );
  const { received } = await enterSeating(page);
  // 누르지 않아도 착석 단계가 되면 음성에 참여하려고 마이크를 요청한다.
  await expect(
    page.getByText('브라우저에서 마이크 사용을 허용해 주세요.'),
  ).toBeVisible();
  await expect.poll(() => requests).toBe(1);
  const mic = page.getByRole('button', { name: '마이크' });
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await mic.click();
  await expect.poll(() => requests).toBe(2);
  // 면접자 화면에는 마이크 버튼 하나만 두고, 따로 있던 음성 버튼은 보여주지 않는다.
  for (const name of ['음성 참여', '음소거', '음성 나가기', '음성 다시 연결'])
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(
      0,
    );
  expect(received).not.toContain('voice.join');
});

test('면접 도중 나가기를 누르면 확인한 뒤 로비로 나간다', async ({ page }) => {
  const { received } = await enterSeating(page);
  const exit = page.getByRole('button', { name: '면접 나가기' });
  const dialog = page.getByRole('dialog', { name: '면접을 나갈까요?' });

  await exit.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    '지금 나가면 이번 면접은 모두 취소돼요.쓴 면접권은 돌아오지 않고 경고가 1회 쌓여요.',
  );
  await dialog.getByRole('button', { name: '계속하기' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/interviews/31/waiting-room');
  expect(received).not.toContain('room.leave');

  await exit.click();
  await dialog.getByRole('button', { name: '나가기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await expect.poll(() => received).toContain('room.leave');
});

test('자유방에서는 나가도 면접이 끝나기 전까지 다시 들어올 수 있다고 안내한다', async ({
  page,
}) => {
  const { received } = await enterSeating(page, {
    reservations: [onDemandReservation],
  });
  const dialog = page.getByRole('dialog', { name: '면접을 나갈까요?' });

  await page.getByRole('button', { name: '면접 나가기' }).click();
  await expect(dialog).toHaveText(
    /지금 나가도 면접이 끝나기 전까지 다시 들어올 수 있어요\./,
  );
  await expect(dialog).not.toContainText('경고');
  await expect(dialog).not.toContainText('면접권');
  await dialog.getByRole('button', { name: '계속하기' }).click();
  await expect(dialog).toBeHidden();
  expect(received).not.toContain('room.leave');
});

test('정규방 면접 중 연결이 끊기면 5분 유예가 지난 뒤 다시 연결을 멈춘다', async ({
  page,
}) => {
  await page.clock.install();
  const { server, connections } = await enterSeating(page, {
    refuseRejoin: true,
  });
  server.close(4000);
  const dialog = page.getByRole('dialog', { name: '앗, 연결이 끊겼어요' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('timer')).toHaveText(/^(5:00|4:59)$/);
  await page.clock.fastForward('06:00');
  await expect(dialog.getByRole('timer')).toHaveText('0:00');
  const tries = connections();
  await page.clock.fastForward('00:30');
  expect(connections()).toBe(tries);
  await dialog.getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(connections).toBe(tries + 1);
});

test('자유방 면접 중 연결이 끊기면 5분이 지나도 계속 다시 연결한다', async ({
  page,
}) => {
  await page.clock.install();
  const { server, connections } = await enterSeating(page, {
    reservations: [onDemandReservation],
    refuseRejoin: true,
  });
  server.close(4000);
  const dialog = page.getByRole('dialog', { name: '앗, 연결이 끊겼어요' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('timer')).toHaveCount(0);
  await page.clock.fastForward('06:00');
  const tried = connections();
  await page.clock.fastForward('00:30');
  await expect.poll(connections).toBeGreaterThan(tried);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('timer')).toHaveCount(0);
  await expect(dialog).not.toContainText('중도포기');
  await expect(
    dialog.getByRole('button', { name: '다시 연결하기' }),
  ).toBeVisible();
});

test('진행 중인 자유방에 마이크 체크 전에 들어오면, 마이크 체크를 마친 뒤에 음성에 참여한다', async ({
  page,
}) => {
  const { received } = await enterSeating(page, {
    reservations: [{ ...onDemandReservation, status: 'RESERVED' }],
    beforeEnter: async () => {
      await installFakeMicrophone(page);
      for (const endpoint of ['cover-letters', 'experiences', 'portfolios'])
        await page.route(`**/members/me/${endpoint}`, (route) =>
          route.fulfill({ json: { items: [] } }),
        );
    },
  });

  // 마이크 체크(녹음) 중에는 방 음성에 들어가지 않는다.
  await expect(micTestDialog(page).getByText('듣고 있어요')).toBeVisible();
  expect(received).not.toContain('voice.join');
  await passMicTest(page);
  await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  await expect
    .poll(() => received.filter((type) => type === 'voice.join'))
    .toHaveLength(1);
  expect(received).toContain('room.completeMicCheck');
});
