import { expect, type Page, type WebSocketRoute } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

const roomPath = '/interviews/31/waiting-room';
const schedule = '/my-page/schedule';
const startsAt = '2026-12-30T10:00:00+09:00';
const endsAt = '2026-12-30T10:50:00+09:00';
const lost = (page: Page) =>
  page.getByRole('dialog', { name: '앗, 연결이 끊겼어요' });
const leave = (page: Page) =>
  page.getByRole('dialog', { name: '면접을 나갈까요?' });

async function setup(
  page: Page,
  stage = 'INTERVIEWING',
  free = false,
  interviewer = false,
) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) problems.push(msg.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(String(response.status()));
  });
  const waiting = stage === 'WAITING';
  const time = new Date(
    waiting ? '2026-12-30T10:12:00+09:00' : '2026-12-30T10:25:00+09:00',
  );
  await page.clock.install({ time });
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await mockRoomAccess(page);
  const booking = {
    id: 101,
    role: interviewer ? 'INTERVIEWER' : 'INTERVIEWEE',
    status: 'ATTENDED',
    waitingRoomOpensAt: startsAt,
    cancelableUntil: null,
    room: {
      id: 31,
      title: '면접',
      scheduleType: free ? 'ON_DEMAND' : 'REGULAR',
      status: waiting ? 'WAITING' : 'IN_PROGRESS',
      startsAt: free ? null : startsAt,
      endsAt: free ? null : endsAt,
      intervieweeSeats: { total: 2, remaining: 1 },
      interviewerSeats: { total: 2, remaining: 1 },
    },
  };
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [booking] } }),
  );
  const messages: string[] = [];
  const sockets: WebSocketRoute[] = [];
  const tickets: string[] = [];
  await page.route('**/api/v1/auth/ws-ticket', (route) => {
    // 로비 실시간 연결도 같은 티켓 API를 쓴다. 면접방 연결 티켓만 센다.
    if (!new URL(page.url()).pathname.startsWith(roomPath))
      return route.fulfill({ json: { ticket: 'lobby', expiresIn: 30 } });
    const ticket = `room-${tickets.length + 1}`;
    tickets.push(ticket);
    return route.fulfill({ json: { ticket, expiresIn: 30 } });
  });
  function send(type: string, payload: object) {
    sockets.at(-1)?.send(JSON.stringify({ type, payload }));
  }
  function enter() {
    send('room.joined', { participantId: 'self' });
    send('room.participants', {
      participants: [
        {
          participantId: 'self',
          nickname: '참가자',
          role: booking.role,
          avatar: '1',
          state: 'CONNECTED',
        },
        {
          participantId: 'peer',
          nickname: interviewer ? '면접자' : '면접관',
          role: interviewer ? 'INTERVIEWEE' : 'INTERVIEWER',
          avatar: '2',
          state: 'CONNECTED',
        },
      ],
    });
  }
  function sync(next: string, text = '첫 질문') {
    send('interview.state', {
      stage: next,
      seatedParticipantIds: ['self'],
      currentQuestion: {
        targetParticipantId: interviewer ? 'peer' : 'self',
        interviewerParticipantId: interviewer ? 'self' : 'peer',
        text,
      },
    });
  }
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    ws.onMessage((raw) => {
      const { type, payload } = JSON.parse(String(raw));
      messages.push(type);
      if (type !== 'room.join') return;
      expect(payload.interviewId).toBe('31');
      sockets.push(ws);
      expect(new URL(ws.url()).searchParams.get('ticket')).toBe(tickets.at(-1));
      if (sockets.length === 1) {
        enter();
        sync(stage);
      }
    });
  });
  await page.goto(free ? roomPath : '/my-page/questions');
  await expect(page).toHaveURL(roomPath);
  await expect(
    page.getByRole('heading', {
      name: waiting ? '면접 대기실' : '면접 진행 중',
    }),
  ).toBeAttached();
  if (waiting) {
    await expect(page.getByRole('region', { name: '참가자' })).toBeVisible();
    await page.evaluate(() =>
      Promise.all(Array.from(document.images, (img) => img.decode())),
    );
  } else if (!interviewer)
    await expect.poll(() => messages).toContain('voice.join');
  return {
    sockets,
    messages,
    problems,
    enter,
    sync,
    tickets,
    send,
    drop: (code = 1011) => sockets.at(-1)?.close({ code }),
  };
}

async function hasDim(page: Page) {
  await expect(lost(page)).toBeVisible();
  const backdrop = await lost(page).evaluate((el) => ({
    modal: el.matches(':modal'),
    color: getComputedStyle(el, '::backdrop').backgroundColor,
  }));
  expect(backdrop.modal).toBe(true);
  expect(backdrop.color).toBe('rgb(25, 40, 57)');
}

test('면접 중 단절 시 기존 질문·딤과 5분을 유지하고 새 단계까지 기다린다', async ({
  page,
}, info) => {
  const room = await setup(page);
  const question = page.getByRole('heading', { name: '첫 질문' });
  await expect(question).toBeVisible();
  const original = await question.elementHandle();
  await room.drop();
  await hasDim(page);
  await expect(lost(page).getByRole('timer')).toHaveText(/^(5:00|4:59)$/);
  expect(await original?.evaluate((el) => el.isConnected)).toBeTruthy();
  await page.screenshot({ path: info.outputPath('interview-lost.png') });
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  await page.clock.fastForward(3000);
  await expect(lost(page).getByRole('timer')).toHaveText(/^4:5[0-7]$/);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  expect(room.tickets).toHaveLength(2);
  room.sync('INTERVIEWING', '다음 질문');
  await expect(lost(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '다음 질문' })).toBeVisible();
  expect(room.messages.filter((m) => m === 'voice.join')).toHaveLength(1);
  expect(room.messages).not.toContain('room.leave');
  expect(room.problems).toEqual([]);
});

test('대기 중에는 단절 5분 뒤에도 출석과 화면을 유지하고 착석부터 유예를 다시 센다', async ({
  page,
}, info) => {
  const room = await setup(page, 'WAITING');
  const heading = await page
    .getByRole('heading', { name: '면접 대기실' })
    .elementHandle();
  await page.context().setOffline(true);
  await hasDim(page);
  await expect(lost(page).getByRole('timer')).toHaveCount(0);
  await expect(lost(page)).toContainText('연결이 끊겼어도 아직 괜찮아요!');
  await page.screenshot({ path: info.outputPath('waiting-lost.png') });
  await page.clock.fastForward('06:00');
  expect(await heading?.evaluate((el) => el.isConnected)).toBeTruthy();
  await expect(lost(page).getByRole('timer')).toHaveCount(0);
  await expect(lost(page)).not.toContainText('중도포기');
  await expect(
    lost(page).getByRole('button', { name: '다시 연결하기' }),
  ).toBeEnabled();
  await page.clock.fastForward('02:05');
  await expect(lost(page).getByRole('timer')).toHaveText(/^4:5\d$/);
  await expect(lost(page).getByRole('button')).toHaveText([
    '면접 나가기',
    '다시 연결하기',
  ]);
  await expect(lost(page)).toContainText('다시 들어올 수 있는 시간');
  await page.context().setOffline(false);
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('SEATING');
  await expect(lost(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  room.sync('INTERVIEWING');
  await expect(page.getByRole('heading', { name: '첫 질문' })).toBeVisible();
  expect(room.problems).toEqual([]);
});

test('기기 시계가 달라도 서버가 알린 대기 종료 시각부터 5분을 센다', async ({
  page,
}) => {
  const room = await setup(page, 'WAITING');
  // 기기 시각은 10:12다. 서버 시각으로는 착석까지 2분이 남았다.
  room.send('interview.state', {
    stage: 'WAITING',
    serverTime: '2026-12-30T10:18:00+09:00',
    stageEndTime: '2026-12-30T10:20:00+09:00',
    seatedParticipantIds: [],
  });
  await room.drop();
  const dialog = lost(page);
  await expect(dialog.getByRole('button', { name: '면접 취소' })).toBeVisible();
  await page.clock.fastForward('01:55');
  await expect(dialog.getByRole('timer')).toHaveCount(0);
  await page.clock.fastForward('00:07');
  await expect(dialog.getByRole('timer')).toHaveText(/^4:5[6-9]$/);
  await expect(
    dialog.getByRole('button', { name: '면접 나가기' }),
  ).toBeVisible();
  await page.clock.fastForward('05:00');
  await expect(dialog.getByRole('timer')).toHaveText('0:00');
  expect(room.problems).toEqual([]);
});

test('유예 시간이 끝나면 자동 연결을 중지하되 노쇼·취소를 판정하지 않는다', async ({
  page,
}) => {
  const room = await setup(page);
  await room.drop();
  await hasDim(page);
  await page.clock.fastForward('05:01');
  await expect(lost(page).getByRole('timer')).toHaveText('0:00');
  await expect(
    lost(page).getByRole('button', { name: '다시 연결하기' }),
  ).toBeVisible();
  await expect(lost(page)).not.toContainText(/노쇼|취소|경고|면접권/);
  await page.clock.fastForward('01:00');
  expect(room.tickets).toHaveLength(1);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  await room.drop(4010);
  await expect(page.getByRole('status')).toContainText('입장 가능 시간이');
  expect(room.problems).toEqual([]);
});

test('자유방은 유예 시간과 경고 없이 5분이 지나도 복구한다', async ({
  page,
}) => {
  const room = await setup(page, 'INTERVIEWING', true);
  await room.drop();
  await hasDim(page);
  await expect(lost(page).getByRole('timer')).toHaveCount(0);
  await expect(lost(page)).not.toContainText(/중도 이탈|경고/);
  await page.clock.fastForward('05:01');
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('INTERVIEWING', '다시 연결된 자유방');
  await expect(
    page.getByRole('heading', { name: '다시 연결된 자유방' }),
  ).toBeVisible();
  expect(room.problems).toEqual([]);
});

for (const [code, reason] of [
  [4003, '입장할 권한'],
  [4009, '다른 탭'],
  [4010, '입장 가능 시간이'],
  [4012, '입장이 종료'],
] as const) {
  test(`서버가 ${code}으로 닫은 탭은 재시도나 강제 복귀를 반복하지 않는다`, async ({
    page,
  }) => {
    const room = await setup(page);
    await room.drop(code);
    await expect(page.getByRole('status')).toContainText(reason);
    await expect(lost(page)).toHaveCount(0);
    await page.clock.fastForward(12000);
    await page.getByRole('link', { name: '내 예약으로 나가기' }).click();
    await expect(page).toHaveURL(schedule);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: '면접 스케줄' }),
    ).toBeVisible();
    expect(room.tickets).toHaveLength(1);
    expect(room.problems).toEqual([]);
  });
}

for (const stage of ['WAITING', 'INTERVIEWING']) {
  test(`${stage} 새로고침과 탭 닫기는 기본 경고, 취소 후 자리를 유지하고 직접 퇴장은 한 번만 처리한다`, async ({
    page,
  }) => {
    const room = await setup(page, stage);
    const exit = page.getByRole('button', { name: '면접 나가기' });
    await exit.click();
    const dialog = leave(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('h2,p,button')).toHaveText([
      '면접을 나갈까요?',
      '지금 나가면 이번 면접은 모두 취소돼요.쓴 면접권은 돌아오지 않고 경고가 1회 쌓여요.',
      '계속하기',
      '나가기',
    ]);
    await expect(dialog).toHaveCSS('width', '600px');
    await expect(dialog).toHaveCSS('height', '244px');
    await dialog.getByRole('button', { name: '계속하기' }).click();
    await expect(dialog).toBeHidden();
    await exit.click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button')).toHaveText(['계속하기', '나가기']);
    await dialog.getByRole('button', { name: '계속하기' }).click();
    await expect(dialog).toBeHidden();
    for (const close of [false, true]) {
      const warning = page.waitForEvent('dialog', { timeout: 5000 });
      if (close) await page.close({ runBeforeUnload: true });
      else
        await page.evaluate(() =>
          window.setTimeout(() => location.reload(), 0),
        );
      const prompt = await warning;
      expect(prompt.type()).toBe('beforeunload');
      await prompt.dismiss();
      await expect(page).toHaveURL(roomPath);
    }
    expect(room.messages).not.toContain('room.leave');
    await exit.click();
    await dialog.getByRole('button', { name: '나가기', exact: true }).click();
    await expect(page).toHaveURL('/lobby');
    await expect
      .poll(() => room.messages.filter((m) => m === 'room.leave'))
      .toHaveLength(1);
    expect(room.problems).toEqual([]);
  });
}

test('대기실에서 열어 둔 연습 화면과 마이크 확인은 재연결 후에도 유지된다', async ({
  page,
}) => {
  const room = await setup(page, 'WAITING');
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  const practice = page.getByRole('dialog', { name: '면접 도우미 김대리' });
  await expect(practice).toBeVisible();
  const panel = await practice.elementHandle();
  await room.drop();
  await hasDim(page);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('WAITING');
  await expect(lost(page)).toHaveCount(0);
  expect(await panel?.evaluate((el) => el.isConnected)).toBeTruthy();
  await expect(practice).toBeVisible();
  await expect
    .poll(() => room.messages.filter((m) => m === 'room.completeMicCheck'))
    .toHaveLength(2);
  expect(room.problems).toEqual([]);
});

test('끊김 중 퇴장을 확정하면 재시도는 정지하고 다음 접속에서만 원래 방을 연다', async ({
  page,
}) => {
  const room = await setup(page);
  await room.drop();
  await hasDim(page);
  await lost(page).getByRole('button', { name: '면접 나가기' }).click();
  await expect(leave(page)).toHaveCount(0);
  await expect(page).toHaveURL('/lobby');
  const attempts = room.tickets.length;
  await page.clock.fastForward(30000);
  expect(room.tickets).toHaveLength(attempts);
  await page.goto('/my-page');
  await expect(page).toHaveURL(roomPath);
  await expect.poll(() => room.tickets.length).toBe(attempts + 1);
  await expect.poll(() => room.sockets.length).toBe(attempts + 1);
  room.enter();
  room.sync('INTERVIEWING', '돌아온 방');
  await expect(page.getByRole('heading', { name: '돌아온 방' })).toBeVisible();
  expect(room.problems).toEqual([]);
});

test('재연결 시 서버에서 취소를 확정하면 복귀를 멈추고 예약이 갱신되기 전에는 반환을 단정하지 않는다', async ({
  page,
}) => {
  const room = await setup(page);
  await room.drop();
  await hasDim(page);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('CANCELED');
  await expect(lost(page)).toHaveCount(0);
  await expect(page.getByRole('dialog')).toContainText('면접이 취소되었어요');
  await expect(page.getByRole('dialog')).not.toContainText('돌려드렸어요');
  await page.getByRole('link', { name: '로비로 돌아가기' }).click();
  await expect(page).toHaveURL('/lobby');
  await page.goto(schedule);
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  expect(room.tickets).toHaveLength(2);
  expect(room.problems).toEqual([]);
});

test('면접관의 질문 카드는 재연결 동안 유지되고 개인 단절로 전체 면접을 종료하지 않는다', async ({
  page,
}) => {
  const room = await setup(page, 'INTERVIEWING', false, true);
  const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
  await expect(sheet).toBeVisible();
  const current = await sheet.elementHandle();
  await room.drop();
  await hasDim(page);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('INTERVIEWING');
  await expect(lost(page)).toHaveCount(0);
  await expect(sheet).toBeVisible();
  expect(await current?.evaluate((el) => el.isConnected)).toBeTruthy();
  expect(room.messages).not.toContain('interview.advanceStage');
  expect(room.messages).not.toContain('room.leave');
  expect(room.problems).toEqual([]);
});

test('같은 탭은 오래 끊겨도 음성을 중복 생성하지 않고 서버 재시작 시에만 새로 참여한다', async ({
  page,
}) => {
  const room = await setup(page);
  await page.context().setOffline(true);
  await hasDim(page);
  await page.clock.fastForward(20000);
  await page.context().setOffline(false);
  await expect.poll(() => room.sockets.length).toBe(2);
  room.send('room.joined', { participantId: 'self' });
  room.send('room.participants', { participants: [{}] });
  room.sync('INTERVIEWING');
  await page.clock.fastForward(1000);
  await expect(lost(page)).toBeVisible();
  room.send('room.participants', {
    participants: [
      {
        participantId: 'self',
        nickname: '참가자',
        role: 'INTERVIEWEE',
        avatar: '1',
        state: 'CONNECTED',
      },
    ],
  });
  await expect(lost(page)).toHaveCount(0);
  await expect.poll(() => room.messages).toContain('voice.restartIce');
  const joins = () => room.messages.filter((m) => m === 'voice.join');
  expect(joins()).toHaveLength(1);
  await room.drop(1001);
  await hasDim(page);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(3);
  room.enter();
  room.sync('INTERVIEWING');
  await expect(lost(page)).toHaveCount(0);
  await expect.poll(joins).toHaveLength(2);
  expect(room.problems).toEqual([]);
});

for (const stage of ['WAITING', 'INTERVIEWING']) {
  test(`${stage} 연결 끊김 시 단계별 시안을 표시하고 추가 확인 없이 바로 로비로 나간다`, async ({
    page,
  }) => {
    const room = await setup(page, stage);
    await room.drop();
    await hasDim(page);
    const dialog = lost(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(dialog).toBeVisible();
    const exitLabel = stage === 'WAITING' ? '면접 취소' : '면접 나가기';
    await expect(dialog.getByRole('button')).toHaveText([
      exitLabel,
      '다시 연결하기',
    ]);
    await expect(dialog.locator('h2')).toHaveText('앗, 연결이 끊겼어요');
    await expect(dialog).toHaveCSS('width', '600px');
    if (stage === 'WAITING') {
      await expect(dialog).toHaveCSS('height', '244px');
      await expect(dialog.locator('p')).toHaveText(
        /^연결이 끊겼어도 아직 괜찮아요!\n면접이 시작되기 전까지 다시 연결되면 정상적으로 참여할 수 있어요\.$/,
        { useInnerText: true },
      );
      await expect(dialog.getByRole('timer')).toHaveCount(0);
    } else {
      await expect(dialog.locator('p')).toHaveText(
        '5분동안 연결되지 않을 시 면접이 중도포기로 간주됩니다.',
      );
      await expect(dialog).toHaveCSS('height', '318px');
      await expect(
        dialog.getByText('다시 들어올 수 있는 시간', { exact: true }),
      ).toBeVisible();
    }
    await expect(dialog.locator('svg')).toHaveCount(0);
    await expect(dialog.getByRole('button').first()).toHaveCSS(
      'width',
      '136px',
    );
    await expect(dialog.getByRole('button').last()).toHaveCSS('width', '392px');
    await dialog.getByRole('button', { name: exitLabel }).click();
    await expect(page).toHaveURL('/lobby');
    await expect(leave(page)).toHaveCount(0);
    expect(room.problems).toEqual([]);
  });
}

test('나가기 확인 중 단절되면 재연결 후 확인창을 다시 띄우지 않는다', async ({
  page,
}) => {
  const room = await setup(page);
  await page.getByRole('button', { name: '면접 나가기' }).click();
  await expect(leave(page)).toBeVisible();
  await room.drop();
  await hasDim(page);
  await expect(leave(page)).toHaveCount(0);
  await lost(page).getByRole('button', { name: '다시 연결하기' }).click();
  await expect.poll(() => room.sockets.length).toBe(2);
  room.enter();
  room.sync('INTERVIEWING', '다음 질문');
  await expect(page.getByRole('heading', { name: '다음 질문' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(room.messages).not.toContain('room.leave');
  expect(room.problems).toEqual([]);
});
