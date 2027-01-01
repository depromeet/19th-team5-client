import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';
import { micTestDialog, voiceReviewDialog } from './support/waitingRoom.ts';
import { disableWebGL } from './support/webgl.ts';

const now = new Date('2026-12-25T14:00:00Z');
const opens = new Date(now.getTime() - 15 * 60_000).toISOString();
const end = new Date(now.getTime() + 35 * 60_000).toISOString();

test('정규방 출석 후 로비 재입장은 숨기고 일정에서만 완료 전까지 제공한다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.clock.setFixedTime(now);
  let status = 'ATTENDED';
  let roomStatus = 'WAITING';
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 502,
            role: 'INTERVIEWER',
            status,
            room: {
              id: 45,
              title: '정규방 QA',
              scheduleType: 'REGULAR',
              status: roomStatus,
              startsAt: opens,
              endsAt: end,
            },
            waitingRoomOpensAt: opens,
            cancelableUntil: new Date(
              now.getTime() - 75 * 60_000,
            ).toISOString(),
          },
        ],
      },
    }),
  );
  await page.goto('/my-page/schedule');
  await expect(page.getByRole('link', { name: '재입장' })).toHaveAttribute(
    'href',
    '/interviews/45/waiting-room',
  );
  await expect(
    page.getByRole('article').filter({ hasText: '정규방 QA' }),
  ).not.toContainText('진행 완료');
  await page.goto('/lobby');
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('button', { name: '재입장' })).toHaveCount(0);
  roomStatus = 'IN_PROGRESS';
  await page.goto('/my-page/schedule');
  await expect(page.getByRole('link', { name: '재입장' })).toBeVisible();
  await expect(page.getByText(/정규방 QA · 진행 중/)).toBeVisible();
  roomStatus = 'FINISHED';
  await page.reload();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('link', { name: '재입장' })).toHaveCount(0);
  roomStatus = 'WAITING';
  status = 'RESERVED';
  await page.reload();
  await expect(page.getByText('입장 가능 시간이 지났어요.')).toBeVisible();
  await expect(page.getByRole('link', { name: /입장/ })).toHaveCount(0);
});

test.describe('관리자 자유방', () => {
  // 잘못된 환경변수와 겹쳐도 자유방의 서버 상태가 시연방 ID보다 우선한다.
  test.use({ demoRoomIds: '196' });
  test('자유방 대기실은 새로고침 후에도 질문을 복원하며 운영자만 시작할 수 있다', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await disableWebGL(page);
    await mockRoomAccess(page);
    await installFakeMicrophone(page);
    let status = 'RESERVED';
    let roomStatus = 'OPEN';
    let puts = 0;
    let reads = 0;
    let items: { question: string; intent: string; answerGuide: string }[] = [];
    let start = () => {};
    const sent: string[] = [];
    await page.route('**/api/v1/reservations', (route) =>
      route.fulfill({
        json: {
          items: [
            {
              id: 234,
              role: 'INTERVIEWER',
              status,
              room: {
                id: 196,
                title: '자유방 QA',
                status: roomStatus,
                scheduleType: 'ON_DEMAND',
                startsAt: null,
                endsAt: null,
                intervieweeSeats: { total: 1, remaining: 0 },
                interviewerSeats: { total: 2, remaining: 0 },
              },
              waitingRoomOpensAt: opens,
              cancelableUntil: null,
            },
          ],
        },
      }),
    );
    await page.route('**/api/v1/interview-rooms/196/**', (route) => {
      if (route.request().method() === 'PUT') {
        puts++;
        items = route.request().postDataJSON().items;
        return route.fulfill({ json: { items } });
      }
      if (route.request().url().endsWith('/questions')) {
        reads++;
        return route.fulfill({ json: { items } });
      }
      return route.fulfill({
        json: {
          items: [
            {
              intervieweeId: 233,
              nickname: '면접자',
              careerLevel: 'UNDER_1Y',
              coverLetters: [{ content: '시험 서류' }],
              experiences: [],
              portfolios: [],
            },
          ],
        },
      });
    });
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      start = () => {
        roomStatus = 'IN_PROGRESS';
        send('interview.state', {
          stage: 'INTERVIEWING',
          seatedParticipantIds: ['self'],
        });
      };
      ws.onMessage((raw) => {
        const { type } = JSON.parse(String(raw));
        sent.push(type);
        if (type === 'room.completeMicCheck') status = 'ATTENDED';
        if (type !== 'room.join') return;
        send('room.joined', { participantId: 'self' });
        send('room.participants', {
          participants: [
            {
              participantId: 'self',
              nickname: '회원',
              role: 'INTERVIEWER',
              avatar: '1',
              state: 'CONNECTED',
            },
          ],
        });
        send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
      });
    });
    await page.goto('/my-page/schedule');
    await expect(page.getByText('자유방', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: '대기실 입장' }).click();
    await passMicTest(page);
    await expect(
      page.getByRole('button', { name: '면접 시작하기' }),
    ).toHaveCount(0);
    await expect(page.getByRole('region', { name: '참가자' })).toContainText(
      '1 / 3',
    );
    await page
      .getByRole('button', { name: '사전질문을 작성해 주세요' })
      .click();
    const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
    await expect(editor.getByText('면접 시작까지')).toHaveCount(0);
    await editor
      .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
      .click();
    await editor
      .getByRole('textbox', { name: '질문', exact: true })
      .fill('자유방 테스트 질문');
    await editor
      .getByRole('textbox', { name: '질문 의도' })
      .fill('자유방 의도');
    await expect.poll(() => puts).toBe(1);
    await expect.poll(() => items[0]?.intent).toBe('자유방 의도');
    await editor
      .getByRole('button', { name: '대기실로 돌아가기', exact: true })
      .last()
      .click();
    await page
      .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
      .getByRole('button', { name: '대기실로 돌아가기' })
      .click();
    await expect(page.getByRole('link')).toHaveCount(0);
    await page.reload();
    await expect(page).toHaveURL('/interviews/196/waiting-room');
    await passMicTest(page);
    await expect.poll(() => reads).toBeGreaterThan(1);
    await page.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
    await page.getByRole('button', { name: '상세보기' }).click();
    await expect(
      page
        .getByRole('dialog', { name: '작성한 질문지' })
        .getByRole('listitem')
        .filter({ hasText: '자유방 테스트 질문' }),
    ).toBeVisible();
    start();
    await expect(
      page.getByRole('heading', { name: '면접 진행 중' }),
    ).toBeAttached();
    await expect(editor).toHaveCount(0);
    expect(sent).not.toContain('interview.advanceStage');
    expect(errors).toEqual([]);
  });
});

test('자유방 예약 확인은 면접권 차감이나 노쇼 제한을 안내하지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const room = {
    id: 196,
    title: '운영자 자유방',
    status: 'OPEN',
    scheduleType: 'ON_DEMAND',
    startsAt: null,
    endsAt: null,
    myReservationId: null,
    seats: {
      INTERVIEWEE: { total: 1, remaining: 1 },
      INTERVIEWER: { total: 2, remaining: 2 },
    },
  };
  let booked = false;
  const receipt = {
    id: 233,
    role: 'INTERVIEWEE',
    status: 'RESERVED',
    room: {
      ...room,
      intervieweeSeats: { total: 1, remaining: 0 },
      interviewerSeats: { total: 2, remaining: 2 },
    },
    waitingRoomOpensAt: opens,
    cancelableUntil: null,
  };
  await page.route('**/api/v1/interview-rooms?*', (route) =>
    route.fulfill({
      json: { items: [{ ...room, myReservationId: booked ? 233 : null }] },
    }),
  );
  await page.route('**/api/v1/reservations', (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({
        roomId: 196,
        role: 'INTERVIEWEE',
      });
      booked = true;
      return route.fulfill({ status: 201, json: receipt });
    }
    return route.fulfill({ json: { items: booked ? [receipt] : [] } });
  });
  await page.goto('/reservations/rooms/196');
  await expect(page).toHaveURL('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  const row = page.getByRole('row', { name: /운영자 자유방/ });
  await expect(row).toContainText('99:99');
  await row.getByRole('button', { name: '예약하기' }).click();
  const dialog = page.getByRole('dialog').last();
  await expect(dialog).toContainText('면접권 없이 참여해요');
  await dialog.getByRole('button', { name: '예약하기' }).click();
  await expect(dialog).toContainText('면접 예약이 완료됐어요');
  await expect(dialog).toContainText('면접 종료 전까지 입장할 수 있어요');
  await expect(dialog).not.toContainText('노쇼 경고');
  await dialog.getByRole('button', { name: '내 예약 보기' }).click();
  await expect(page.getByRole('link', { name: '대기실 입장' })).toBeVisible();
  await expect(page.getByRole('button', { name: '예약 취소' })).toBeVisible();
});

async function enterMemberRoom(
  page: Page,
  scheduleType: 'ON_DEMAND' | 'REGULAR',
  initialStage: 'WAITING' | 'SEATING' | 'INTERVIEWING',
  status: 'RESERVED' | 'ATTENDED',
) {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  const free = scheduleType === 'ON_DEMAND';
  const self = {
    participantId: 'self',
    role: 'INTERVIEWEE',
    nickname: '면접자',
    avatar: '1',
    state: 'CONNECTED',
  };
  const reservation = {
    id: 502,
    role: self.role,
    status,
    room: {
      id: 31,
      title: '출석 확인',
      scheduleType,
      status: initialStage === 'WAITING' ? 'OPEN' : 'IN_PROGRESS',
      startsAt: free ? null : opens,
      endsAt: free ? null : end,
    },
    waitingRoomOpensAt: opens,
    cancelableUntil: null,
  };
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [reservation] } }),
  );
  const sent: string[] = [];
  let advance = (_stage: string) => {};
  let disconnect = () => {};
  let rejoining = false;
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    disconnect = () => {
      rejoining = true;
      ws.close({ code: 4000 });
    };
    advance = (stage) =>
      send('interview.state', {
        stage,
        seatedParticipantIds: stage === 'INTERVIEWING' ? ['self'] : [],
      });
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', { participants: [self] });
      if (!rejoining) advance(initialStage);
    });
  });
  expect((await page.goto('/interviews/31/waiting-room'))?.status()).toBe(200);
  return {
    disconnect: () => disconnect(),
    advance: (stage: string) => advance(stage),
    checkCount: () =>
      sent.filter((type) => type === 'room.completeMicCheck').length,
  };
}

for (const stage of ['SEATING', 'INTERVIEWING'] as const) {
  test(`자유방 ${stage} 첫 입장 시 마이크 확인 뒤에만 출석한다`, async ({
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
    const room = await enterMemberRoom(page, 'ON_DEMAND', stage, 'RESERVED');
    await expect(micTestDialog(page)).toBeVisible();
    expect(room.checkCount()).toBe(0);
    await passMicTest(page);
    await expect.poll(room.checkCount).toBe(1);
    await expect(
      page.getByRole('heading', {
        name: stage === 'SEATING' ? '착석' : '면접 진행 중',
      }),
    ).toBeAttached();
    expect(errors).toEqual([]);
  });
}

test('자유방 마이크 테스트 도중 운영자가 시작해도 녹음 확인을 마칠 수 있다', async ({
  page,
}) => {
  const room = await enterMemberRoom(page, 'ON_DEMAND', 'WAITING', 'RESERVED');
  const mic = micTestDialog(page);
  await expect(mic.getByText('듣고 있어요')).toBeVisible();
  await mic.getByRole('button', { name: '완료', exact: true }).click();
  await expect(voiceReviewDialog(page)).toBeVisible();
  room.advance('SEATING');
  room.advance('INTERVIEWING');
  expect(room.checkCount()).toBe(0);
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  await expect.poll(room.checkCount).toBe(1);
});

test('자유방 출석자가 진행 중 재입장하면 바로 면접을 이어간다', async ({
  page,
}) => {
  const room = await enterMemberRoom(
    page,
    'ON_DEMAND',
    'INTERVIEWING',
    'ATTENDED',
  );
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  await expect(micTestDialog(page)).toHaveCount(0);
  expect(room.checkCount()).toBe(0);
});

test('정규방 조기 종료 후 예약 응답이 진행 중이어도 로비와 일정에서 재입장을 숨긴다', async ({
  page,
}) => {
  await page.clock.setFixedTime(now);
  const room = await enterMemberRoom(
    page,
    'REGULAR',
    'INTERVIEWING',
    'ATTENDED',
  );
  await expect(
    page.getByRole('heading', { name: '면접 진행 중' }),
  ).toBeAttached();
  room.advance('FINISHED');
  await page.getByRole('button', { name: '로비로 돌아가기' }).click();
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await expect(
    page.getByRole('heading', { name: '예약된 면접이 없습니다' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '재입장' })).toHaveCount(0);
  await page.goto('/my-page/schedule');
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('link', { name: '재입장' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /진행 완료/ })).toBeVisible();
});

test('자유방은 대기 중 착석 신호를 받으면 한 번만 카운트다운한다', async ({
  page,
}) => {
  const room = await enterMemberRoom(page, 'ON_DEMAND', 'WAITING', 'RESERVED');
  await passMicTest(page);
  await expect(page.getByRole('link')).toHaveCount(0);
  room.advance('SEATING');
  const sit = page.getByRole('button', { name: '앉기' });
  for (const seconds of [3, 2, 1]) {
    const timer = page.getByRole('timer', {
      name: `면접 시작까지 ${seconds}초`,
    });
    await expect(timer).toBeVisible();
    await expect(timer).toHaveText(
      seconds === 1
        ? '곧 면접이 시작됩니다.'
        : `${seconds}초뒤 면접이 시작됩니다.`,
    );
    await expect(sit).toHaveCount(0);
    room.advance('SEATING');
  }
  await expect(sit).toBeVisible();
  await expect(page.getByText('곧 면접이 시작됩니다.')).toHaveCount(0);
});

test('자유방 단절 중 착석으로 바뀌면 복귀 시 카운트다운을 건너뛴다', async ({
  page,
}) => {
  const room = await enterMemberRoom(page, 'ON_DEMAND', 'WAITING', 'RESERVED');
  await passMicTest(page);
  await expect.poll(room.checkCount).toBe(1);
  room.disconnect();
  // 같은 ID로 재입장한 뒤 기존 WAITING 화면에서 출석을 재전송할 때까지 기다린다.
  await expect.poll(room.checkCount).toBe(2);
  room.advance('SEATING');
  await expect(page.getByRole('heading', { name: '착석' })).toBeAttached();
  await expect(page.getByRole('timer', { name: /면접 시작까지/ })).toHaveCount(
    0,
    { timeout: 1000 },
  );
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();
});
