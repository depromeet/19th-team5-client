import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

const roomPath = '/interviews/31/waiting-room';
const schedule = '/my-page/schedule';
const startsAt = '2026-12-30T10:00:00+09:00';
const endsAt = '2026-12-30T10:50:00+09:00';

async function setup(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) problems.push(msg.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(String(response.status()));
  });
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await mockRoomAccess(page);
  await page.clock.setFixedTime(new Date('2026-12-30T10:25:00+09:00'));
  const room = {
    id: 31,
    title: '정규 면접',
    scheduleType: 'REGULAR',
    status: 'IN_PROGRESS',
    startsAt,
    endsAt,
    intervieweeSeats: { total: 2, remaining: 1 },
    interviewerSeats: { total: 2, remaining: 1 },
  };
  const booking = {
    id: 101,
    room,
    role: 'INTERVIEWEE',
    status: 'ATTENDED',
    waitingRoomOpensAt: startsAt,
    cancelableUntil: null,
  };
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [booking] } }),
  );
  const messages: string[] = [];
  let advance = (_stage: string) => {};
  await page.routeWebSocket(/\/ws\?ticket=/, (socket) => {
    const send = (type: string, payload: object) =>
      socket.send(JSON.stringify({ type, payload }));
    advance = (stage) =>
      send('interview.state', {
        stage,
        seatedParticipantIds: ['self'],
        ...(stage === 'INTERVIEWING' && {
          serverTime: '2026-12-30T10:25:00+09:00',
          stageEndTime: endsAt,
        }),
      });
    socket.onMessage((raw) => {
      const { type, payload } = JSON.parse(String(raw));
      messages.push(type);
      if (type !== 'room.join') return;
      expect(payload.interviewId).toBe('31');
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: '면접자',
            avatar: '1',
            role: booking.role,
            state: 'CONNECTED',
          },
        ],
      });
      advance(room.status === 'WAITING' ? 'WAITING' : 'INTERVIEWING');
    });
  });
  return {
    booking,
    room,
    messages,
    problems,
    advance: (s: string) => advance(s),
  };
}

test('출석한 면접자는 다른 주소를 직접 열어도 진행 중인 면접으로 돌아간다', async ({
  page,
}) => {
  const { messages, problems } = await setup(page);
  await page.goto(schedule);
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  expect(messages.filter((m) => m === 'room.join')).toHaveLength(1);
  expect(problems).toEqual([]);
});

test('개방 시간에 낯선 주소를 열어도 대기실로 가고, 직접 나가기는 한 번만 허용한다', async ({
  page,
}) => {
  const { booking, room, problems } = await setup(page);
  await page.clock.setFixedTime(new Date(startsAt));
  booking.status = 'RESERVED';
  room.status = 'WAITING';
  await page.goto('/outside?from=link');
  await expect(page).toHaveURL(roomPath);
  await passMicTest(page);
  const exit = page.getByRole('button', { name: '면접 나가기' });
  await exit.click();
  const dialog = page.getByRole('dialog', { name: '면접을 나갈까요?' });
  await dialog.getByRole('button', { name: '계속하기' }).click();
  await expect(page).toHaveURL(roomPath);
  await exit.click();
  await dialog.getByRole('button', { name: '나가기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await page.goto('/my-page/questions');
  await expect(page).toHaveURL(roomPath);
  expect(problems).toEqual([]);
});

test('직접 퇴장한 면접자가 4분 뒤 다른 주소를 열면 복귀하고 서버에서 노쇼가 확정되면 복귀하지 않는다', async ({
  page,
}) => {
  const { booking, messages, problems } = await setup(page);
  await page.goto(schedule);
  await expect(page).toHaveURL(roomPath);
  const exit = async () => {
    await page.getByRole('button', { name: '면접 나가기' }).click();
    const dialog = page.getByRole('dialog', { name: '면접을 나갈까요?' });
    await expect(dialog.getByRole('button')).toHaveText(['계속하기', '나가기']);
    await dialog.getByRole('button', { name: '나가기', exact: true }).click();
    await expect(page).toHaveURL('/lobby');
  };
  await exit();
  await expect
    .poll(() => messages.filter((type) => type === 'room.leave'))
    .toHaveLength(1);
  await page.clock.setFixedTime(new Date('2026-12-30T10:29:00+09:00'));
  await page.goto('/my-page/questions');
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  await exit();
  await expect
    .poll(() => messages.filter((type) => type === 'room.leave'))
    .toHaveLength(2);
  await page.clock.setFixedTime(new Date('2026-12-30T10:34:01+09:00'));
  booking.status = 'NO_SHOW';
  await page.goto(schedule);
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  expect(messages.filter((type) => type === 'room.join')).toHaveLength(2);
  expect(messages.filter((type) => type === 'room.leave')).toHaveLength(2);
  expect(problems).toEqual([]);
});

test('예약 시간 밖, 첫 입장 마감, 노쇼, 취소, 종료 및 자유방은 강제 이동하지 않는다', async ({
  page,
}) => {
  const { booking, room, messages, problems } = await setup(page);
  async function check(time: string) {
    await page.clock.setFixedTime(new Date(`2026-12-30T${time}+09:00`));
    await page.goto(schedule);
    await expect(
      page.getByRole('heading', { name: '면접 스케줄' }),
    ).toBeVisible();
    await expect(page).toHaveURL(schedule);
  }
  room.status = 'WAITING';
  booking.status = 'RESERVED';
  await check('09:59:59');
  await check('10:10:00');
  booking.status = 'NO_SHOW';
  await check('10:01:00');
  booking.status = 'CANCELED';
  await check('10:01:00');
  booking.status = 'ATTENDED';
  room.status = 'CANCELED';
  await check('10:25:00');
  room.status = 'FINISHED';
  await check('10:40:00');
  room.status = 'IN_PROGRESS';
  await check('10:50:00');
  room.scheduleType = 'ON_DEMAND';
  await check('10:25:00');
  expect(messages).not.toContain('room.join');
  expect(problems).toEqual([]);
});

test('면접 중 다른 방 주소로 접속해도 본인 방으로 이동하며 조기 종료 후에는 풀린다', async ({
  page,
}) => {
  const { advance, problems } = await setup(page);
  await page.goto('/interviews/32/waiting-room');
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  advance('FINISHED');
  await expect(
    page.getByRole('dialog', { name: '수고했어요, 면접 끝!' }),
  ).toBeVisible();
  await page.goto(schedule);
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  await expect(page).toHaveURL(schedule);
  expect(problems).toEqual([]);
});

test('조기 종료 뒤 예정 종료 전 새 탭에서도 원래 주소를 유지하고 입장하지 않는다', async ({
  page,
  context,
}) => {
  const first = await setup(page);
  await page.goto(schedule);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  first.advance('FINISHED');
  await expect(
    page.getByRole('dialog', { name: '수고했어요, 면접 끝!' }),
  ).toBeVisible();

  const tab = await context.newPage();
  const second = await setup(tab);
  await tab.clock.setFixedTime(new Date('2026-12-30T10:42:00+09:00'));
  for (const status of ['IN_PROGRESS', 'FINISHED']) {
    second.room.status = status;
    await tab.goto(schedule);
    await expect(
      tab.getByRole('heading', { name: '면접 스케줄' }),
    ).toBeVisible();
    await expect(tab).toHaveURL(schedule);
    await expect(tab.getByRole('link', { name: '재입장' })).toHaveCount(0);
    expect(second.messages).not.toContain('room.join');
  }
  expect(second.problems).toEqual([]);
  expect(first.problems).toEqual([]);
});

async function enterFromSchedule(
  page: Page,
  role: 'INTERVIEWEE' | 'INTERVIEWER',
) {
  const setupRoom = await setup(page);
  const { booking, room } = setupRoom;
  await page.route('**/api/v1/members/me/questions?*', (route) =>
    route.fulfill({ json: { groups: [] } }),
  );
  booking.role = role;
  room.status = 'WAITING';
  booking.status = 'RESERVED';
  await page.clock.setFixedTime(new Date('2026-12-30T09:59:59+09:00'));
  await page.goto(schedule);
  await page.getByRole('link', { name: '내 질문 보관함' }).click();
  await expect(page).toHaveURL('/my-page/questions');
  room.status = 'IN_PROGRESS';
  booking.status = 'ATTENDED';
  await page.clock.setFixedTime(new Date('2026-12-30T10:25:00+09:00'));
  await page.getByRole('link', { name: '면접 스케줄' }).click();
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  return setupRoom;
}

test('브라우저 뒤로가기를 해도 면접 중 연결과 방이 유지된다', async ({
  page,
}) => {
  const { messages, problems } = await enterFromSchedule(page, 'INTERVIEWEE');
  await page.getByRole('button', { name: '면접 나가기' }).click();
  await page.getByRole('button', { name: '나가기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('button', { name: '재입장' })).toHaveCount(0);
  await page.getByRole('link', { name: '마이페이지' }).click();
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  await page.goBack();
  const dialog = page.getByRole('dialog', { name: '면접을 나갈까요?' });
  await expect(dialog).toContainText('지금 나가면 이번 면접은 모두 취소돼요.');
  await dialog.getByRole('button', { name: '계속하기' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  expect(messages.filter((m) => m === 'room.join')).toHaveLength(2);
  expect(messages.filter((m) => m === 'room.leave')).toHaveLength(1);
  expect(problems).toEqual([]);
});

test('면접관 뒤로가기와 나가기 아이콘은 15분을 기준으로 같은 종료 확인창을 사용한다', async ({
  page,
}) => {
  const { messages, problems } = await enterFromSchedule(page, 'INTERVIEWER');
  const early = page.getByRole('dialog', {
    name: '면접 시작 후 15분이 지나지 않았어요',
  });
  const finish = page.getByRole('dialog', { name: '면접을 종료할까요?' });
  await page.goBack();
  await expect(early.getByRole('button', { name: '종료하기' })).toBeDisabled();
  await expect(
    page.getByRole('dialog', { name: '면접을 나갈까요?' }),
  ).toHaveCount(0);
  await early.getByRole('button', { name: '계속 진행하기' }).click();
  await expect(page).toHaveURL(roomPath);
  await page.getByRole('button', { name: '면접 종료하기' }).click();
  await expect(early).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(early).toHaveCount(0);
  expect(messages).not.toContain('interview.advanceStage');
  await page.clock.setFixedTime(new Date('2026-12-30T10:35:00+09:00'));
  await page.goBack();
  await finish.getByRole('button', { name: '예', exact: true }).click();
  await expect
    .poll(() => messages.filter((type) => type === 'interview.advanceStage'))
    .toHaveLength(1);
  expect(messages).not.toContain('room.leave');
  expect(problems).toEqual([]);
});

test('예약 조회 장애가 계속되면 자동 재시도를 멈추고 전체 화면에서 다시 시도하면 복귀한다', async ({
  page,
}) => {
  const { messages } = await setup(page);
  let failures = 0;
  await page.route(
    '**/api/v1/reservations',
    (route) => {
      failures++;
      return route.fulfill({ status: 503, json: {} });
    },
    { times: 3 },
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(schedule);
  const failure = page.getByRole('alert');
  await expect(failure).toContainText('예약 내역을 확인하지 못했어요.');
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(failure.getByRole('heading')).toBeVisible();
  await expect(failure).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '면접 스케줄' })).toHaveCount(
    0,
  );
  expect(failures).toBe(3);
  expect(messages).not.toContain('room.join');
  await failure.getByRole('button', { name: '다시 시도' }).click();
  await expect(page).toHaveURL(roomPath);
  await expect(failure).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
});

test('최초 예약 조회가 실패하면 다른 화면을 보여 주지 않고 재시도 후 원래 방으로 돌아간다', async ({
  page,
}) => {
  await setup(page);
  await page.route(
    '**/api/v1/reservations',
    (route) => route.fulfill({ status: 503, json: {} }),
    { times: 1 },
  );
  await page.goto(schedule);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '면접 스케줄' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0);
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
});

test('최초 예약 확인 중에는 별도의 안내 문구나 버튼을 띄우지 않는다', async ({
  page,
}) => {
  const { problems } = await setup(page);
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const request = page.waitForRequest('**/api/v1/reservations');
  await page.route(
    '**/api/v1/reservations',
    async (route) => {
      await pending;
      await route.fallback();
    },
    { times: 1 },
  );
  await page.goto(schedule);
  await request;
  try {
    await expect(page.locator('#root')).toHaveText('');
    await expect(page.getByRole('button')).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  expect(problems).toEqual([]);
});
