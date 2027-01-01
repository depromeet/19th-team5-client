import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

for (const role of ['INTERVIEWEE', 'INTERVIEWER']) {
  test(`applies room snapshots and sends actions as ${role}`, async ({
    page,
  }) => {
    await mockRoomAccess(page);
    const received: string[] = [];
    // 대기 단계가 끝났다는 서버 신호. 대기실에는 단계를 넘기는 버튼이 없다.
    let finishWaiting = () => {};
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      const participants = [
        {
          participantId: 'self',
          nickname: 'Member',
          avatar: '1',
          role,
          state: 'CONNECTED',
        },
        {
          participantId: 'other',
          nickname: 'Candidate',
          avatar: '2',
          role: 'INTERVIEWEE',
          state: 'CONNECTED',
        },
      ];
      const stage = (stage: string, extra: object = {}) =>
        send('interview.state', {
          stage,
          seatedParticipantIds: [],
          ...(stage === 'INTERVIEWING'
            ? {
                serverTime: new Date().toISOString(),
                stageEndTime: new Date(Date.now() + 14 * 60_000).toISOString(),
              }
            : {}),
          ...extra,
        });
      finishWaiting = () =>
        stage(role === 'INTERVIEWER' ? 'INTERVIEWING' : 'SEATING');
      ws.onMessage((raw) => {
        const { type, payload } = JSON.parse(String(raw));
        received.push(type);
        switch (type) {
          case 'room.join':
            send('room.joined', { participantId: 'self' });
            send('room.participants', { participants });
            stage('WAITING');
            break;
          case 'interview.sit':
            stage('INTERVIEWING', { seatedParticipantIds: ['self'] });
            break;
          case 'interview.askQuestion':
            expect(payload).toEqual({
              targetParticipantId: 'other',
              text: '간단하게 자기소개 부탁드려요.',
            });
            stage('INTERVIEWING', {
              currentQuestion: { ...payload, interviewerParticipantId: 'self' },
            });
            break;
          case 'interview.advanceStage':
            expect(payload.expectedStage).toBe('INTERVIEWING');
            stage('FINISHED');
            break;
        }
      });
    });
    await installFakeMicrophone(page);
    await page.goto('/interviews/31/waiting-room');
    await passMicTest(page);
    const scene = page.getByRole('region', { name: '3D 면접장' });
    await expect(scene).toHaveCount(0);
    finishWaiting();
    await expect(scene).toBeVisible();
    if (role === 'INTERVIEWEE') {
      await page.getByRole('button', { name: '앉기' }).click();
      await expect(
        page.getByRole('heading', { name: '면접 진행 중' }),
      ).toBeVisible();
      await expect(scene).toBeVisible();
      await expect(
        page.getByRole('button', { name: '면접 종료하기' }),
      ).toHaveCount(0);
    } else {
      await page.getByRole('button', { name: '질문 보내기' }).click();
      await expect(
        page.getByText('질문을 소리 내어 읽어 주세요'),
      ).toBeVisible();
      await page.getByRole('button', { name: '면접 종료하기' }).click();
      await page
        .getByRole('dialog', { name: '면접을 종료할까요?' })
        .getByRole('button', { name: '예', exact: true })
        .click();
      await expect(scene).toHaveCount(0);
      await expect(
        page.getByRole('link', { name: '평가표 작성하기' }),
      ).toHaveAttribute('href', '/write-review?roomId=31');
    }
    expect(received).not.toContain('room.setReady');
  });
}

test('checks questions and the early finish restriction in realtime-dev', async ({
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.E2E_REALTIME_DEV !== '1',
    'Requires local realtime-dev.',
  );
  test.setTimeout(90_000);
  expect(new URL(process.env.VITE_REALTIME_URL ?? '').hostname).toBe(
    '127.0.0.1',
  );
  const roomId = String(Date.now());
  const contexts = await Promise.all(
    ['m1', 'm3', 'm4'].map(() => browser.newContext({ baseURL })),
  );
  try {
    const errors: string[] = [];
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    await Promise.all(
      pages.map(async (page, index) => {
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('response', (response) => {
          if (response.status() >= 400) errors.push(String(response.status()));
        });
        await mockRoomAccess(page, ['m1', 'm3', 'm4'][index]);
        await disableWebGL(page);
        await installFakeMicrophone(page);
        await page.goto(`/interviews/${roomId}/waiting-room`);
        await passMicTest(page);
        await expect(
          page.getByRole('heading', { name: '대기 중' }),
        ).toBeVisible();
      }),
    );
    const [interviewer, ...candidates] = pages;
    await Promise.all(
      candidates.map((page) =>
        page.getByRole('button', { name: '앉기' }).click({ timeout: 45_000 }),
      ),
    );
    await interviewer.getByRole('button', { name: '질문 보내기' }).click();
    await expect(
      candidates[0].getByRole('heading', {
        name: '간단하게 자기소개 부탁드려요.',
      }),
    ).toBeVisible();
    await interviewer.getByRole('button', { name: '면접 종료하기' }).click();
    const early = interviewer.getByRole('dialog', {
      name: '면접 시작 후 15분이 지나지 않았어요',
    });
    await expect(
      early.getByRole('button', { name: '종료하기' }),
    ).toBeDisabled();
    await early.getByRole('button', { name: '계속 진행하기' }).click();
    await expect(
      interviewer.getByRole('button', { name: '질문 보내기' }),
    ).toBeVisible();
    await expect(
      candidates[0].getByRole('button', { name: '면접 종료하기' }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test('선택한 면접자의 개별 질문을 메모 탭에서도 전송하고, 종료 확인창에서 계속 진행한다', async ({
  page,
}, testInfo) => {
  await mockRoomAccess(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(String(r.status()));
  });
  await page.route('**/interviewees', (r) =>
    r.fulfill({
      json: {
        items: [
          {
            intervieweeId: 97,
            nickname: '조용한 고래',
            coverLetters: [],
            experiences: [],
            portfolios: [],
          },
        ],
      },
    }),
  );
  await page.route('**/interviewees/97/questions', (r) =>
    r.fulfill({
      json: {
        items: [{ question: '결과가 예상과 달랐다면요?', intent: '가설 검증' }],
      },
    }),
  );
  const messages: { type: string; payload?: object }[] = [];
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) =>
    ws.onMessage((raw) => {
      const msg = JSON.parse(String(raw));
      messages.push(msg);
      if (msg.type !== 'room.join') return;
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      send('room.joined', { participantId: 'i1' });
      send('room.participants', {
        participants: [
          ['i1', '면접관', 'INTERVIEWER'],
          ['c1', '차분한 수달', 'INTERVIEWEE'],
          ['c2', '조용한 고래', 'INTERVIEWEE'],
        ].map(([participantId, nickname, role]) => ({
          participantId,
          nickname,
          role,
          avatar: '1',
          state: 'CONNECTED',
        })),
      });
      const now = Date.now();
      send('interview.state', {
        stage: 'INTERVIEWING',
        seatedParticipantIds: [],
        serverTime: new Date(now).toISOString(),
        stageEndTime: new Date(now + 600000).toISOString(),
      });
    }),
  );
  await page.goto('/interviews/31/waiting-room');
  await page.getByRole('radio', { name: '조용한 고래' }).press('Space');
  await page.getByRole('tab', { name: '개별 질문 1' }).click();
  const memo = page.getByRole('textbox', { name: '면접 메모' });
  await memo.fill('가설을 먼저 확인함');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await page.getByRole('tab', { name: '메모', exact: true }).click();
  await expect(
    page.getByText('가설을 먼저 확인함', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: '질문 보내기' }).click();
  await expect
    .poll(() => messages.filter((m) => m.type === 'interview.askQuestion'))
    .toEqual([
      {
        type: 'interview.askQuestion',
        payload: {
          targetParticipantId: 'c2',
          text: '결과가 예상과 달랐다면요?',
        },
      },
    ]);
  await page.getByRole('radio', { name: '차분한 수달' }).press('Space');
  await expect(page.getByText('아직 저장한 메모가 없어요.')).toBeVisible();
  await page.getByRole('tab', { name: /공통 질문/ }).click();
  const screenshot = testInfo.outputPath('interviewer.png');
  await page.screenshot({ path: screenshot });
  await testInfo.attach('면접관 질문 카드', {
    path: screenshot,
    contentType: 'image/png',
  });
  expect(errors).toEqual([]);
  // 질문 카드에는 혼자 나가는 링크 없이 종료 확인창을 여는 아이콘만 있다.
  await expect(
    page.getByRole('link', { name: '내 예약으로 나가기' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: '면접 종료하기' }).click();
  const confirm = page.getByRole('dialog', { name: '면접을 종료할까요?' });
  await confirm.getByRole('button', { name: '아니오' }).click();
  await expect(confirm).toHaveCount(0);
  expect(messages.some((m) => m.type === 'interview.advanceStage')).toBe(false);
});

test('새로고침 뒤 남긴 자유 메모가 이전에 저장한 자유 메모를 덮어쓰지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const memoKey = 'moing:interview-memos:v1:["member@example.test","31"]';
  // 새로고침 전에 남긴 자유 메모. 면접 중 메모 목록은 새로고침하면 비어 있다.
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        savedAt: Date.now(),
        byNickname: {
          '차분한 수달': {
            'free-1': {
              part: 'free',
              questionNumber: 1,
              text: '첫 자유 메모',
              title: '자유 질문',
            },
          },
        },
      }),
    );
  }, memoKey);
  await page.route('**/interviewees', (r) =>
    r.fulfill({ json: { items: [] } }),
  );
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) =>
    ws.onMessage((raw) => {
      const msg = JSON.parse(String(raw));
      if (msg.type !== 'room.join') return;
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      send('room.joined', { participantId: 'i1' });
      send('room.participants', {
        participants: [
          ['i1', '면접관', 'INTERVIEWER'],
          ['c1', '차분한 수달', 'INTERVIEWEE'],
        ].map(([participantId, nickname, role]) => ({
          participantId,
          nickname,
          role,
          avatar: '1',
          state: 'CONNECTED',
        })),
      });
      const now = Date.now();
      send('interview.state', {
        stage: 'INTERVIEWING',
        seatedParticipantIds: [],
        serverTime: new Date(now).toISOString(),
        stageEndTime: new Date(now + 600000).toISOString(),
      });
    }),
  );
  await page.goto('/interviews/31/waiting-room');
  await page.getByRole('tab', { name: '메모', exact: true }).click();
  await page.getByRole('textbox', { name: '면접 메모' }).fill('둘째 자유 메모');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect
    .poll(async () => {
      const raw = await page.evaluate(
        (key) => localStorage.getItem(key),
        memoKey,
      );
      const memos = raw ? JSON.parse(raw).byNickname['차분한 수달'] : {};
      return Object.fromEntries(
        Object.entries(memos as Record<string, { text: string }>).map(
          ([key, memo]) => [key, memo.text],
        ),
      );
    })
    .toEqual({ 'free-1': '첫 자유 메모', 'free-2': '둘째 자유 메모' });
});

test('면접 중 닉네임이 겹친 면접자의 메모는 평가표용으로 남기지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const memoKey = 'moing:interview-memos:v1:["member@example.test","31"]';
  await page.route('**/interviewees', (r) =>
    r.fulfill({ json: { items: [] } }),
  );
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) =>
    ws.onMessage((raw) => {
      const msg = JSON.parse(String(raw));
      if (msg.type !== 'room.join') return;
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      send('room.joined', { participantId: 'i1' });
      send('room.participants', {
        participants: [
          ['i1', '면접관', 'INTERVIEWER'],
          ['c1', '차분한 수달', 'INTERVIEWEE'],
          ['c2', '차분한 수달', 'INTERVIEWEE'],
        ].map(([participantId, nickname, role]) => ({
          participantId,
          nickname,
          role,
          avatar: '1',
          state: 'CONNECTED',
        })),
      });
      const now = Date.now();
      send('interview.state', {
        stage: 'INTERVIEWING',
        seatedParticipantIds: [],
        serverTime: new Date(now).toISOString(),
        stageEndTime: new Date(now + 600000).toISOString(),
      });
    }),
  );
  await page.goto('/interviews/31/waiting-room');
  await page.getByRole('tab', { name: '메모', exact: true }).click();
  await page.getByRole('textbox', { name: '면접 메모' }).fill('누구 메모인지');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  // 면접 중 화면에는 남고, 평가표용 저장본에는 겹친 닉네임만 기록한다.
  await expect(page.getByText('누구 메모인지', { exact: false })).toBeVisible();
  await expect
    .poll(async () => {
      const raw = await page.evaluate(
        (key) => localStorage.getItem(key),
        memoKey,
      );
      const stored = raw ? JSON.parse(raw) : {};
      return {
        ambiguous: stored.ambiguous ?? [],
        memos: Object.keys(stored.byNickname?.['차분한 수달'] ?? {}),
      };
    })
    .toEqual({ ambiguous: ['차분한 수달'], memos: [] });
});
