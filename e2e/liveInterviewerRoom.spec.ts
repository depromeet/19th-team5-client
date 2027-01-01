import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

type Send = (type: string, payload: object) => void;
type Message = { type: string; payload?: Record<string, unknown> };

const participants = [
  ['c1', '차분한 수달', 'INTERVIEWEE'],
  ['i1', '단단한 곰', 'INTERVIEWER'],
  ['c2', '조용한 고래', 'INTERVIEWEE'],
  ['i2', '느긋한 여우', 'INTERVIEWER'],
].map(([participantId, nickname, role]) => ({
  participantId,
  nickname,
  role,
  avatar: '1',
  state: 'CONNECTED',
}));

/** 운영자가 시작한 자유방(RSV-12)의 면접관 출석 예약. 자유방은 `startsAt`이 없다. */
const onDemandReservation = {
  id: 702,
  role: 'INTERVIEWER',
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

/**
 * 면접관(i1)으로 면접 진행 단계에 들어온다. 면접이 끝날 때까지 남은 시간(ms)을 정해 보낸다.
 * 서버로 보낸 메시지와, 서버 대신 진행 상태를 보내는 함수를 돌려준다.
 */
async function enterInterview(
  page: Page,
  {
    remainingMs,
    reservations,
    replyToQuestion = true,
  }: {
    remainingMs: number;
    reservations?: object[];
    /** false면 질문을 받아도 새 진행 상태를 보내지 않는다. 서버가 아직 저장 중인 상태다. */
    replyToQuestion?: boolean;
  },
) {
  await disableWebGL(page);
  await mockRoomAccess(page);
  if (reservations)
    await page.route('**/api/v1/reservations', (route) =>
      route.fulfill({ json: { items: reservations } }),
    );
  const messages: Message[] = [];
  let send: Send = () => {};
  const endsAt = Date.now() + remainingMs;
  const stage = (stage: string, extra: object = {}) =>
    send('interview.state', {
      stage,
      seatedParticipantIds: [],
      serverTime: new Date().toISOString(),
      stageStartTime: new Date().toISOString(),
      ...(stage === 'INTERVIEWING'
        ? { stageEndTime: new Date(endsAt).toISOString() }
        : {}),
      ...extra,
    });
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    send = (type, payload) => ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      const message: Message = JSON.parse(String(raw));
      messages.push(message);
      switch (message.type) {
        case 'room.join':
          send('room.joined', { participantId: 'i1' });
          send('room.participants', { participants });
          stage('INTERVIEWING');
          break;
        case 'interview.askQuestion':
          if (replyToQuestion)
            stage('INTERVIEWING', {
              currentQuestion: {
                ...message.payload,
                interviewerParticipantId: 'i1',
              },
            });
          break;
        case 'interview.advanceStage':
          stage('FINISHED');
          break;
      }
    });
  });
  await page.goto('/interviews/31/waiting-room');
  await expect(
    page.getByRole('dialog', { name: '면접관 질문 카드' }),
  ).toBeVisible();
  return {
    messages,
    sentOf: (type: string) => messages.filter((m) => m.type === type),
    send: (type: string, payload: object) => send(type, payload),
    stage,
  };
}

test('면접 중에는 질문을 고칠 수 없고 쓴 그대로 보낸 뒤 소리 내어 읽으라고 안내한다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const { sentOf } = await enterInterview(page, { remainingMs: 20 * 60_000 });
  const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
  await expect(sheet.getByRole('textbox', { name: '질문' })).toHaveCount(0);
  await expect(sheet.getByText('간단하게 자기소개 부탁드려요.')).toBeVisible();
  await expect(sheet.getByText('의도 · 핵심 경험을')).toBeVisible();
  // 아직 보낸 질문이 없으면 읽으라는 안내도 없다.
  const toast = page.getByText('질문을 소리 내어 읽어 주세요');
  await expect(toast).toHaveCount(0);
  await sheet.getByRole('button', { name: '질문 보내기' }).click();
  await expect
    .poll(() => sentOf('interview.askQuestion').map((m) => m.payload))
    .toEqual([
      { targetParticipantId: 'c1', text: '간단하게 자기소개 부탁드려요.' },
    ]);
  await expect(toast).toBeVisible();
  // 장면 위에 보낸 질문을 따로 띄우지 않는다.
  await expect(page.getByText('차분한 수달 · 간단하게')).toHaveCount(0);
  await expect(toast).toHaveCount(0, { timeout: 6_000 });
  expect(errors).toEqual([]);
});

test('보낸 질문을 서버가 저장하는 동안에는 다음 질문을 보낼 수 없다', async ({
  page,
}) => {
  const { sentOf, stage } = await enterInterview(page, {
    remainingMs: 20 * 60_000,
    replyToQuestion: false,
  });
  const send = page.getByRole('button', { name: '질문 보내기' });
  await send.click();
  await expect(send).toBeDisabled();
  stage('INTERVIEWING', {
    currentQuestion: {
      targetParticipantId: 'c1',
      interviewerParticipantId: 'i1',
      text: '간단하게 자기소개 부탁드려요.',
    },
  });
  await expect(send).toBeEnabled();
  expect(sentOf('interview.askQuestion')).toHaveLength(1);
});

test('다른 면접관의 질문이 저장돼도 거절된 질문의 읽기 안내는 다시 뜨지 않는다', async ({
  page,
}) => {
  const { send, sentOf, stage } = await enterInterview(page, {
    remainingMs: 20 * 60_000,
    replyToQuestion: false,
  });
  const button = page.getByRole('button', { name: '질문 보내기' });
  const toast = page.getByText('질문을 소리 내어 읽어 주세요');
  const alert = page.getByText('요청을 적용하지 못했어요.');
  await button.click();
  await expect(toast).toBeVisible();

  send('interview.error', {
    reason: 'FAILED_PRECONDITION',
    metadata: { cause: 'question-pending' },
  });
  await expect(alert).toBeVisible();
  await expect(toast).toHaveCount(0);
  await expect(button).toBeEnabled();
  stage('INTERVIEWING', {
    currentQuestion: {
      targetParticipantId: 'c1',
      interviewerParticipantId: 'i2',
      text: '간단하게 자기소개 부탁드려요.',
    },
  });

  await expect(alert).toHaveCount(0);
  await expect(toast).toHaveCount(0);
  expect(sentOf('interview.askQuestion')).toHaveLength(1);
});

test('이전 오류 안내가 남았어도 재전송한 질문은 내 질문이 저장될 때까지 잠근다', async ({
  page,
}) => {
  const { send, sentOf, stage } = await enterInterview(page, {
    remainingMs: 20 * 60_000,
    replyToQuestion: false,
  });
  const button = page.getByRole('button', { name: '질문 보내기' });
  const toast = page.getByText('질문을 소리 내어 읽어 주세요');
  await button.click();
  await expect(button).toBeDisabled();
  send('interview.error', {
    reason: 'FAILED_PRECONDITION',
    metadata: { cause: 'question-pending' },
  });
  await expect(page.getByText('요청을 적용하지 못했어요.')).toBeVisible();
  await expect(button).toBeEnabled();

  await button.click();
  await expect(button).toBeDisabled();
  await expect(toast).toBeVisible();
  const question = {
    targetParticipantId: 'c1',
    text: '간단하게 자기소개 부탁드려요.',
  };
  stage('INTERVIEWING', {
    currentQuestion: { ...question, interviewerParticipantId: 'i2' },
  });
  await expect(page.getByText('요청을 적용하지 못했어요.')).toHaveCount(0);
  await expect(button).toBeDisabled();
  stage('INTERVIEWING', {
    currentQuestion: { ...question, interviewerParticipantId: 'i1' },
  });
  await expect(button).toBeEnabled();
  expect(sentOf('interview.askQuestion')).toHaveLength(2);
});

test('참가자 목록은 면접자, 면접관 순서로 두고 나는 내 역할 맨 앞에 둔다', async ({
  page,
}) => {
  await enterInterview(page, { remainingMs: 20 * 60_000 });
  const names = page
    .getByRole('region', { name: '참가자' })
    .getByRole('listitem');
  await expect(names).toHaveCount(4);
  const texts = await names.allInnerTexts();
  expect(texts.map((t) => t.split('\n')[0])).toEqual([
    '차분한 수달',
    '조용한 고래',
    expect.stringContaining('단단한 곰'),
    '느긋한 여우',
  ]);
});

test('면접 시작 후 15분 전에는 취소 경고를 보여 주고 정상 종료를 차단한다', async ({
  page,
}) => {
  const { sentOf } = await enterInterview(page, { remainingMs: 20 * 60_000 });
  // 질문 카드 헤더에는 나가기 아이콘 하나만 둔다.
  await expect(
    page.getByRole('link', { name: '내 예약으로 나가기' }),
  ).toHaveCount(0);
  const exit = page.getByRole('button', { name: '면접 종료하기' });
  await exit.click();
  const dialog = page.getByRole('dialog', {
    name: '면접 시작 후 15분이 지나지 않았어요',
  });
  await expect(dialog).toContainText(
    '지금 종료하면 면접 취소로 처리돼요.면접권은 돌아오지 않고 경고가 1회 쌓여요.',
  );
  const finish = dialog.getByRole('button', { name: '종료하기' });
  await expect(finish).toBeDisabled();
  await finish.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(sentOf('interview.advanceStage')).toEqual([]);
  await exit.click();
  await dialog.getByRole('button', { name: '계속 진행하기' }).click();
  await expect(dialog).toHaveCount(0);
  expect(sentOf('interview.advanceStage')).toEqual([]);
  await expect(exit).toBeVisible();
});

test('면접 시작 후 15분이 지나면 일반 종료 확인창을 띄운다', async ({
  page,
}) => {
  const { sentOf } = await enterInterview(page, { remainingMs: 10 * 60_000 });
  const exit = page.getByRole('button', { name: '면접 종료하기' });
  await exit.click();
  const dialog = page.getByRole('dialog', { name: '면접을 종료할까요?' });
  await expect(dialog).toContainText(
    '모든 참가자의 면접이 끝나고 피드백을 작성합니다.',
  );
  await dialog.getByRole('button', { name: '아니오' }).click();
  await expect(dialog).toHaveCount(0);
  expect(sentOf('interview.advanceStage')).toEqual([]);
  await exit.click();
  await dialog.getByRole('button', { name: '예', exact: true }).click();
  await expect
    .poll(() => sentOf('interview.advanceStage').map((m) => m.payload))
    .toEqual([{ expectedStage: 'INTERVIEWING' }]);
});

test('정규방 종료 카드는 당일 마감과 면접권 안내를 보이고 1시간 넘게 남은 마감을 시:분:초로 센다', async ({
  page,
}) => {
  const { stage } = await enterInterview(page, { remainingMs: 10 * 60_000 });
  const deadline = Date.now() + (2 * 3600 + 5 * 60 + 30) * 1000;
  await page.route('**/evaluations', (route) =>
    route.fulfill({
      json: { deadline: new Date(deadline).toISOString(), interviewees: [] },
    }),
  );
  stage('FINISHED');
  const end = page.getByRole('dialog', { name: '수고했어요, 면접 끝!' });
  await expect(end).toContainText(
    '면접 당일 23:59까지 마이페이지에서 피드백을 이어서 작성할 수 있어요.',
  );
  await expect(end).toContainText(
    '기한 내에 제출하지 않으면 면접권을 받을 수 없어요.',
  );
  await expect(end).toContainText('평가표를 내면 +1장');
  await expect(end.getByText(/^2:0[45]:\d\d$/)).toBeVisible();
  await expect(
    end.getByRole('link', { name: '평가표 작성하기' }),
  ).toHaveAttribute('href', '/write-review?roomId=31');
});

test('자유방은 15분이 지나면 정상 종료할 수 있고 종료 카드에 면접권 안내를 두지 않는다', async ({
  page,
}) => {
  const { sentOf } = await enterInterview(page, {
    remainingMs: 14 * 60_000,
    reservations: [onDemandReservation],
  });
  await page.getByRole('button', { name: '면접 종료하기' }).click();
  const dialog = page.getByRole('dialog', { name: '면접을 종료할까요?' });
  await dialog.getByRole('button', { name: '예', exact: true }).click();
  await expect
    .poll(() => sentOf('interview.advanceStage').map((m) => m.payload))
    .toEqual([{ expectedStage: 'INTERVIEWING' }]);
  const end = page.getByRole('dialog', { name: '수고했어요, 면접 끝!' });
  await expect(end).toContainText(
    '면접 당일 23:59까지 마이페이지에서 피드백을 이어서 작성할 수 있어요.',
  );
  await expect(end).not.toContainText('면접권');
});

test('자유방에서 14분 59초와 15분 정각에 정상 종료 가능 여부가 바뀐다', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date());
  const { stage, sentOf } = await enterInterview(page, {
    remainingMs: 18 * 60000,
    reservations: [onDemandReservation],
  });
  const now = Date.now();
  const elapsed = (seconds: number) =>
    stage('INTERVIEWING', {
      serverTime: new Date(now).toISOString(),
      stageEndTime: new Date(now + (1800 - seconds) * 1000).toISOString(),
    });
  await page.getByRole('button', { name: '면접 종료하기' }).click();
  const early = page.getByRole('dialog', {
    name: '면접 시작 후 15분이 지나지 않았어요',
  });
  await expect(early).toContainText('지금 종료하면 면접 취소로 처리돼요.');
  elapsed(899);
  await expect(early.getByRole('button', { name: '종료하기' })).toBeDisabled();
  expect(sentOf('interview.advanceStage')).toHaveLength(0);
  elapsed(900);
  await page
    .getByRole('dialog', { name: '면접을 종료할까요?' })
    .getByRole('button', { name: '예', exact: true })
    .click();
  await expect.poll(() => sentOf('interview.advanceStage')).toHaveLength(1);
});

test('개발용 16분 방도 착석부터 15분이 지나기 전에는 정상 종료할 수 없다', async ({
  page,
}) => {
  const { stage } = await enterInterview(page, { remainingMs: 4 * 60000 });
  const now = Date.now();
  stage('SEATING', {
    stageStartTime: new Date(now - 12 * 60000).toISOString(),
  });
  await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  stage('INTERVIEWING');
  await page.getByRole('button', { name: '면접 종료하기' }).click();
  await expect(
    page
      .getByRole('dialog', { name: '면접 시작 후 15분이 지나지 않았어요' })
      .getByRole('button', { name: '종료하기' }),
  ).toBeDisabled();
});
