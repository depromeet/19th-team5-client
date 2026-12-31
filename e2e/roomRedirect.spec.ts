import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess } from './support/memberRoom.ts';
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
      send('interview.state', { stage, seatedParticipantIds: ['self'] });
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
