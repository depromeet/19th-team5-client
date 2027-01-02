import { expect, type Locator, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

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

/** 면접 준비에서 저장한 서류와 질문. 자기소개서는 서버처럼 제목 없이 본문만 온다. */
const interviewees = [
  {
    intervieweeId: 7,
    nickname: '차분한 수달',
    avatarId: 2,
    careerLevel: 'UNDER_1Y',
    activityLevel: { name: 'Lv.2' },
    coverLetters: [{ content: '사용자 인터뷰로 예약 완료율을 높였어요.' }],
    experiences: [
      {
        title: '좌석 예약 서비스',
        role: '프로덕트 디자이너',
        startMonth: '2025-03',
        endMonth: null,
        description: '예약 흐름을 다시 설계했어요.',
      },
    ],
    portfolios: [
      {
        fileName: 'portfolio.pdf',
        sizeBytes: 100,
        url: 'https://files.example.test/portfolio.pdf',
        expiresAt: '2099-01-01T00:00:00Z',
      },
      {
        fileName: 'old.pdf',
        sizeBytes: 100,
        url: 'https://files.example.test/old.pdf',
        expiresAt: '2000-01-01T00:00:00Z',
      },
    ],
  },
  {
    intervieweeId: 9,
    nickname: '단단한 곰',
    avatarId: 1,
    careerLevel: 'OVER_3Y',
    coverLetters: [{ content: '디자인 시스템을 처음부터 만들었어요.' }],
    experiences: [],
    portfolios: [],
  },
];
const questions: Record<string, object[]> = {
  '7': [
    {
      question: '인터뷰 대상은 어떻게 골랐나요?',
      intent: '표본 설계',
      answerGuide: '기준과 한계를 함께 말한다',
    },
  ],
  '9': [],
};

/** 실시간 서버 대신 대기 중인 방에 입장시킨다. 시작까지 10분 남았다. */
async function joinWaitingRoomAs(
  page: Page,
  participantId: string,
  remaining = 600_000,
  onClock?: (setRemaining: (ms: number) => void) => void,
  onRoster?: (update: (members: typeof participants) => void) => void,
) {
  const messages: { type: string; payload?: object }[] = [];
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    function syncTime(ms: number) {
      const now = Date.now();
      send('interview.state', {
        stage: 'WAITING',
        seatedParticipantIds: [],
        serverTime: new Date(now).toISOString(),
        stageEndTime: new Date(now + ms).toISOString(),
      });
    }
    onClock?.(syncTime);
    ws.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      messages.push(message);
      if (message.type !== 'room.join') return;
      send('room.joined', { participantId });
      const update = (members: typeof participants) =>
        send('room.participants', { participants: members });
      update(onRoster ? participants.slice(0, 1) : participants);
      onRoster?.(update);
      syncTime(remaining);
    });
  });
  return messages;
}

/** 면접 준비 API를 대신한다. 부른 경로를 기록해 언제 불렀는지 확인한다. */
async function mockDocuments(page: Page, status = 200) {
  const requested: string[] = [];
  await page.route('**/api/v1/interview-rooms/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    expect(route.request().method()).toBe('GET');
    requested.push(path);
    if (status !== 200)
      return route.fulfill({ status, json: { code: 'DOCUMENTS_NOT_OPEN' } });
    const id = path.match(/interviewees\/(\d+)\/questions$/)?.[1];
    if (id) return route.fulfill({ json: { items: questions[id] } });
    expect(path).toBe('/api/v1/interview-rooms/31/interviewees');
    return route.fulfill({ json: { items: interviewees } });
  });
  return requested;
}

async function expectPortraits(dialog: Locator, current: string, next: string) {
  const profile = dialog.getByRole('tabpanel').locator('img');
  const switcher = dialog.getByRole('button', {
    name: /로 변경$|질문 작성하기$/,
  });
  await expect(profile).toHaveAttribute('src', current);
  await expect(switcher.locator('img')).toHaveAttribute('src', next);
}

test('실시간 면접관 대기실에서 작성한 질문지와 면접자 서류를 읽고 편집 진입할 수 있다', async ({
  browser,
  baseURL,
}) => {
  const contexts = await Promise.all(
    [0, 1, 2].map(() => browser.newContext({ baseURL })),
  );
  try {
    const [interviewer, closed, candidate] = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    for (const page of [interviewer, closed, candidate]) {
      await disableWebGL(page);
      await mockRoomAccess(page);
      await installFakeMicrophone(page);
    }

    // 면접관: 마이크 체크 후 사전질문 상태를 조회한다.
    const requested = await mockDocuments(interviewer);
    await joinWaitingRoomAs(interviewer, 'interviewer');
    await interviewer.goto('/interviews/31/waiting-room');
    await passMicTest(interviewer);
    const open = interviewer.getByRole('button', {
      name: '내 사전 질문 펼치기',
    });
    await expect(open).toBeVisible();
    await expect.poll(() => requested.length).toBe(3);
    await open.hover();
    const summary = interviewer.getByRole('complementary', {
      name: '작성한 질문 1개',
    });
    await expect(summary).toContainText('차분한 수달질문 1개');
    await expect(summary).toContainText('단단한 곰질문 0개');
    await summary.getByRole('button', { name: '상세보기' }).click();
    const sheet = interviewer.getByRole('dialog', { name: '작성한 질문지' });
    await expect(sheet).toBeVisible();
    const otter = '/images/signup/girlProfile.png';
    const bear = '/images/signup/boyProfile.png';
    await expectPortraits(sheet, otter, bear);
    await expect(sheet.getByText('면접 시작까지')).toBeVisible();
    await expect(sheet.getByText('신입 · Lv.2')).toBeVisible();
    await expect(sheet.getByText('자기소개서 1')).toBeVisible();
    await expect(
      sheet.getByText('사용자 인터뷰로 예약 완료율을 높였어요.'),
    ).toBeVisible();
    await expect(
      sheet.getByText('인터뷰 대상은 어떻게 골랐나요?'),
    ).toBeVisible();
    await expect(sheet.getByRole('textbox')).toHaveCount(0);
    // 미리보기는 유효한 HTTPS 주소만 열고, 만료된 주소는 요청하지 않는다.
    await interviewer.route(
      'https://files.example.test/portfolio.pdf',
      (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<p>Portfolio preview</p>',
        }),
    );
    let expiredRequested = false;
    await interviewer.route('https://files.example.test/old.pdf', (route) => {
      expiredRequested = true;
      return route.abort();
    });
    await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
    await expect(sheet.getByText('좌석 예약 서비스')).toBeVisible();
    await expect(sheet.getByText('2025-03 ~ 현재')).toBeVisible();
    await sheet
      .getByRole('listitem')
      .filter({ hasText: 'portfolio.pdf' })
      .getByRole('button', { name: '열어보기' })
      .click();
    const file = interviewer.getByRole('dialog', { name: 'portfolio.pdf' });
    await expect(file.locator('iframe')).toHaveAttribute(
      'src',
      'https://files.example.test/portfolio.pdf',
    );
    await file.getByRole('button', { name: '포트폴리오 닫기' }).click();
    await sheet
      .getByRole('listitem')
      .filter({ hasText: 'old.pdf' })
      .getByRole('button', { name: '열어보기' })
      .click();
    const expired = interviewer.getByRole('dialog', { name: 'old.pdf' });
    await expect(expired.locator('iframe')).toHaveCount(0);
    await expect(
      expired.getByText(
        '미리보기를 불러올 수 없어요. 서류를 다시 열어 주세요.',
      ),
    ).toBeVisible();
    expect(expiredRequested).toBe(false);
    await expired.getByRole('button', { name: '포트폴리오 닫기' }).click();
    await sheet.getByRole('button', { name: '단단한 곰로 변경' }).click();
    await expectPortraits(sheet, bear, otter);
    await expect(sheet.getByText('3년 이상', { exact: true })).toBeVisible();
    await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
    await expect(
      sheet.getByText('단단한 곰님이 이력서, 포트폴리오를 등록하지 않았어요'),
    ).toBeVisible();
    await sheet.getByRole('tab', { name: '자기소개서' }).click();
    await expect(
      sheet.getByText('이 면접자에게 작성한 질문이 없어요'),
    ).toBeVisible();
    await expect(
      sheet.getByRole('button', { name: /질문 추가|수정|저장|삭제/ }),
    ).toHaveCount(0);
    await expect(sheet.getByRole('textbox')).toHaveCount(0);
    await sheet.getByRole('button', { name: '사전질문 작성' }).click();
    const editor = interviewer.getByRole('dialog', {
      name: '면접 준비해볼까요?',
    });
    await expect(
      editor.getByRole('heading', {
        name: '단단한 곰님에게 물어볼 질문을 작성해주세요',
      }),
    ).toBeVisible();
    await expect(
      editor.getByText('디자인 시스템을 처음부터 만들었어요.'),
    ).toBeVisible();
    await expectPortraits(editor, bear, otter);
    await editor.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
    await expect(
      editor.getByText('자소서를 바탕으로 질문을 작성해주세요.'),
    ).toBeVisible();
    await expect(
      editor.getByRole('complementary', { name: '추천 질문' }),
    ).toHaveCount(0);
    await editor
      .getByRole('button', { name: '차분한 수달님 질문 작성하기' })
      .click();
    await expectPortraits(editor, otter, bear);
    await interviewer.keyboard.press('Escape');
    await interviewer
      .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
      .getByRole('button', { name: '대기실로 돌아가기' })
      .click();
    await expect(editor).toHaveCount(0);
    await open.click();
    await interviewer.getByRole('button', { name: '상세보기' }).click();
    await interviewer.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    // 서류 열람 시간이 아니면 이유를 알리고 다시 조회할 수 있다.
    await mockDocuments(closed, 409);
    await joinWaitingRoomAs(closed, 'interviewer');
    await closed.goto('/interviews/31/waiting-room');
    await passMicTest(closed);
    await closed.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
    await expect(closed.getByRole('button', { name: '상세보기' })).toHaveCount(
      0,
    );
    await expect(closed.getByRole('alert')).toContainText(
      '서류 열람 시간이 아니에요.',
    );
    await expect(
      closed.getByRole('button', { name: '다시 시도' }),
    ).toBeVisible();

    // 면접자에게는 작성한 질문지가 없다.
    await joinWaitingRoomAs(candidate, 'candidate');
    await candidate.goto('/interviews/31/waiting-room');
    await passMicTest(candidate);
    await expect(
      candidate.getByRole('heading', { name: '대기 중' }),
    ).toBeVisible();
    await expect(
      candidate.getByRole('button', { name: '내 사전 질문 펼치기' }),
    ).toHaveCount(0);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test('사전질문 작성은 대기실에서만 열리고 서버 자동 저장, 수정, 삭제, 후보별 완료 상태를 유지한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  const persisted = structuredClone(questions);
  const writes: { id: string; items: object[] }[] = [];
  let failNext = false;
  await page.route('**/api/v1/interview-rooms/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const id = path.match(/interviewees\/(\d+)\/questions$/)?.[1];
    if (!id) return route.fulfill({ json: { items: interviewees } });
    if (route.request().method() === 'PUT') {
      const items = route.request().postDataJSON().items;
      writes.push({ id, items });
      if (failNext) {
        failNext = false;
        return route.fulfill({ status: 503, json: {} });
      }
      persisted[id] = items;
    }
    return route.fulfill({ json: { items: persisted[id] } });
  });
  const sent = await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await expect(
    page.getByRole('button', { name: '사전질문을 작성해 주세요' }),
  ).toHaveCount(0);
  expect(sent.map((m) => m.type)).not.toContain('voice.join');
  await passMicTest(page);
  await expect.poll(() => sent.map((m) => m.type)).toContain('voice.join');
  expect(
    sent.findIndex((m) => m.type === 'room.completeMicCheck'),
  ).toBeLessThan(sent.findIndex((m) => m.type === 'voice.join'));
  expect(sent).toContainEqual({
    type: 'voice.setMuted',
    payload: { muted: true },
  });
  const notice = page.getByRole('button', { name: '사전질문을 작성해 주세요' });
  await notice.hover();
  await page.waitForTimeout(250);
  await expect(notice).toBeVisible();
  await notice.click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await expect(editor).toBeVisible();
  // 편집 화면에는 마이크 토글이 없다. 마이크는 3D 대기실에서만 조작한다.
  await expect(editor.getByRole('button', { name: '마이크' })).toHaveCount(0);
  await editor
    .getByRole('button', { name: '단단한 곰님 질문 작성하기' })
    .click();
  await expect(editor.getByText('1/2명 완료')).toBeVisible();
  await expect(
    editor.getByRole('region', { name: '차분한 수달 서류' }),
  ).toHaveCount(0);
  await editor
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  const input = editor.getByRole('textbox', { name: '질문', exact: true });
  const intent = editor.getByRole('textbox', { name: /질문 의도/ });
  await input.fill('프로젝트에서 맡은 역할은 무엇인가요?');
  await expect(
    editor.getByRole('button', { name: '저장', exact: true }),
  ).toBeDisabled();
  await intent.fill('a'.repeat(51));
  await expect(editor.getByText('50자 이내로 줄여 주세요')).toBeVisible();
  await expect(
    editor.getByRole('button', { name: '저장', exact: true }),
  ).toBeDisabled();
  expect(writes).toHaveLength(0);
  failNext = true;
  await intent.fill('협업 방식 확인');
  await expect(editor.getByRole('alert')).toContainText(
    '질문을 저장하지 못했어요',
  );
  await editor.getByRole('button', { name: '다시 저장' }).click();
  await expect
    .poll(() => persisted['9'])
    .toEqual([
      {
        question: '프로젝트에서 맡은 역할은 무엇인가요?',
        intent: '협업 방식 확인',
        answerGuide: '',
      },
    ]);
  await expect(editor.getByText('2/2명 완료')).toBeVisible();
  await editor.getByRole('button', { name: '저장', exact: true }).click();
  await editor
    .getByRole('button', { name: '프로젝트에서 맡은 역할은 무엇인가요?' })
    .click();
  await editor.getByRole('button', { name: '1번 질문 수정' }).click();
  await intent.fill('문제 해결 확인');
  await expect
    .poll(() => persisted['9'])
    .toEqual([
      {
        question: '프로젝트에서 맡은 역할은 무엇인가요?',
        intent: '문제 해결 확인',
        answerGuide: '',
      },
    ]);
  await editor.getByRole('button', { name: '저장', exact: true }).click();
  await editor
    .getByRole('button', { name: '프로젝트에서 맡은 역할은 무엇인가요?' })
    .click();
  await editor.getByRole('button', { name: '1번 질문 삭제' }).click();
  await page
    .getByRole('dialog', { name: '질문을 삭제할까요?' })
    .getByRole('button', { name: '삭제하기' })
    .click();
  await expect.poll(() => persisted['9']).toEqual([]);
  await expect(editor.getByText('1/2명 완료')).toBeVisible();
  await editor
    .getByRole('button', { name: '대기실로 돌아가기', exact: true })
    .last()
    .click();
  await page
    .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
    .getByRole('button', { name: '대기실로 돌아가기' })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(notice).toBeVisible();
});

test('면접 시작 5분 전 미작성 면접자 알림을 띄우고 시작 시 편집을 닫는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  await mockDocuments(page);
  await page.clock.install();
  await joinWaitingRoomAs(page, 'interviewer', 240_000);
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  const notice = page.getByRole('button', { name: '사전질문을 작성해 주세요' });
  await notice.focus();
  await notice.press('Enter');
  const soon = page.getByRole('dialog', { name: '곧 면접이 시작돼요' });
  await expect(soon).toBeVisible();
  await soon.getByRole('button', { name: '단단한 곰님 질문 작성하기' }).click();
  await expect(
    page.getByRole('heading', {
      name: '단단한 곰님에게 물어볼 질문을 작성해주세요',
    }),
  ).toBeVisible();
});

test('질문 3개 제한과 추천 질문 새로고침, 200자 검증을 적용한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  const persisted = structuredClone(questions);
  await page.route('**/api/v1/interview-rooms/**', async (route) => {
    const id = new URL(route.request().url()).pathname.match(
      /interviewees\/(\d+)\/questions$/,
    )?.[1];
    if (!id) return route.fulfill({ json: { items: interviewees } });
    if (route.request().method() === 'PUT')
      persisted[id] = route.request().postDataJSON().items;
    return route.fulfill({ json: { items: persisted[id] } });
  });
  await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  const suggestions = editor.getByRole('complementary', { name: '추천 질문' });
  const before = await suggestions.textContent();
  await suggestions.getByRole('button', { name: '새로고침' }).click();
  expect(await suggestions.textContent()).not.toBe(before);
  for (let n = 0; n < 2; n++) {
    await editor.getByRole('button', { name: '+ 질문 추가하기' }).click();
    const input = editor.getByRole('textbox', { name: '질문', exact: true });
    const intent = editor.getByRole('textbox', { name: '질문 의도' });
    if (n === 0) {
      await input.fill('가'.repeat(201));
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(editor.getByText('200자 이내로 줄여 주세요')).toBeVisible();
    }
    await input.fill(`질문 ${n + 2}`);
    await intent.fill('협업 경험');
    await editor.getByRole('button', { name: '저장', exact: true }).click();
    await expect.poll(() => persisted['7'].length).toBe(n + 2);
    await expect(
      editor.getByRole('button', { name: '저장', exact: true }),
    ).toHaveCount(0);
  }
  await expect(
    editor.getByRole('button', { name: '+ 질문 추가하기' }),
  ).toBeDisabled();
  await expect(
    editor.getByText('질문은 3개까지 만들 수 있어요.'),
  ).toBeVisible();
  await expect(
    editor.getByRole('button', { name: '질문 채택' }).first(),
  ).toBeDisabled();
});

test('저장이 계속 실패해도 돌아가기와 Esc에서 미저장 확인 후 나갈 수 있다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  let puts = 0;
  await page.route('**/api/v1/interview-rooms/**', (route) => {
    const id = new URL(route.request().url()).pathname.match(
      /interviewees\/(\d+)\/questions$/,
    )?.[1];
    if (!id) return route.fulfill({ json: { items: interviewees } });
    if (route.request().method() === 'PUT') {
      puts++;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({ json: { items: questions[id] } });
  });
  await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await editor.getByRole('button', { name: '+ 질문 추가하기' }).click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('미저장 질문');
  await editor.getByRole('textbox', { name: '질문 의도' }).fill('협업 확인');
  await expect(editor.getByRole('alert')).toContainText(
    '질문을 저장하지 못했어요',
  );
  await editor
    .getByRole('button', { name: '대기실로 돌아가기', exact: true })
    .last()
    .click();
  const confirm = page.getByRole('dialog', { name: '작성 중인 질문이 있어요' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(
    editor.getByRole('textbox', { name: '질문', exact: true }),
  ).toHaveValue('미저장 질문');
  await page.keyboard.press('Escape');
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await expect(editor).toHaveCount(0);
  expect(puts).toBeGreaterThan(0);
});

test('3초 카운트다운으로 편집기가 닫혀도 유효한 마지막 입력을 즉시 저장한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  const persisted = structuredClone(questions);
  persisted['9'] = [
    { question: '프로젝트 소개', intent: '경험 확인', answerGuide: '' },
  ];
  const writes: { id: string; items: object[] }[] = [];
  await page.route('**/api/v1/interview-rooms/**', (route) => {
    const id = new URL(route.request().url()).pathname.match(
      /interviewees\/(\d+)\/questions$/,
    )?.[1];
    if (!id) return route.fulfill({ json: { items: interviewees } });
    if (route.request().method() === 'PUT') {
      const items = route.request().postDataJSON().items;
      writes.push({ id, items });
      persisted[id] = items;
    }
    return route.fulfill({ json: { items: persisted[id] } });
  });
  let setRemaining: (ms: number) => void = () => {};
  await joinWaitingRoomAs(page, 'interviewer', 600_000, (clock) => {
    setRemaining = clock;
  });
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
  await page
    .getByRole('button', { name: '사전질문 작성', exact: true })
    .click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await editor.getByRole('button', { name: '+ 질문 추가하기' }).click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('마지막 질문');
  setRemaining(3950);
  await expect(editor.getByText('00:04', { exact: true })).toBeVisible();
  await editor.getByRole('textbox', { name: '질문 의도' }).fill('마지막 의도');
  expect(writes).toHaveLength(0);
  setRemaining(2900);
  await expect(editor).toHaveCount(0);
  await expect
    .poll(() => writes)
    .toEqual([
      {
        id: '7',
        items: [
          ...questions['7'],
          { question: '마지막 질문', intent: '마지막 의도', answerGuide: '' },
        ],
      },
    ]);
});

test('면접관은 자기소개서가 없을 때 포트폴리오나 공통 질문을 참고해 질문을 작성한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  await page.route('**/api/v1/interview-rooms/31/interviewees', (route) =>
    route.fulfill({
      json: {
        items: [
          { ...interviewees[0], coverLetters: [], experiences: [] },
          { ...interviewees[1], nickname: '코뿔소', coverLetters: [] },
        ],
      },
    }),
  );
  await page.route('**/interviewees/7/questions', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  const writes: object[] = [];
  await page.route('**/interviewees/9/questions', (route) => {
    if (route.request().method() === 'PUT')
      writes.push(...route.request().postDataJSON().items);
    return route.fulfill({ json: { items: writes } });
  });
  await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  const panel = editor.getByRole('tabpanel');
  const guideText = panel.getByText(
    '이력 · 포트폴리오를 바탕으로 질문을 작성해주세요.',
  );
  await expect(guideText).toBeVisible();
  await expect(guideText).toHaveCSS('font-size', '16px');
  await expect(panel.locator('strong')).toHaveCSS('font-size', '20px');
  const icon = panel.locator('span[aria-hidden="true"]');
  await expect(icon).toHaveCSS('height', '56px');
  expect(Math.round((await icon.boundingBox())?.y ?? 0)).toBe(578);
  await expect(
    editor.getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' }),
  ).toBeEnabled();
  await editor.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await expect(editor.getByText('portfolio.pdf')).toBeVisible();
  await editor.getByRole('button', { name: '코뿔소님 질문 작성하기' }).click();
  await expect(
    editor.getByText('코뿔소님이 자기소개서를 등록하지 않았어요'),
  ).toBeVisible();
  const guide = editor.getByText('공통 질문 위주로 준비해주세요.');
  await expect(guide).toBeVisible();
  await editor.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await expect(guide).toBeVisible();
  await expect(
    editor.getByRole('complementary', { name: '추천 질문' }),
  ).toHaveCount(0);
  await editor
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('지원 동기는 무엇인가요?');
  await editor.getByRole('textbox', { name: '질문 의도' }).fill('지원 동기');
  await expect
    .poll(() => writes)
    .toEqual([
      {
        question: '지원 동기는 무엇인가요?',
        intent: '지원 동기',
        answerGuide: '',
      },
    ]);
});

test('면접자가 늦게 입장하면 서류를 갱신하고 다시 연 서류에서 새 PDF 링크를 사용한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  let join = () => {};
  let joined = false;
  let renew = false;
  let reads = 0;
  const renewedUrl = 'https://files.example.test/new.pdf';
  await page.route(renewedUrl, (route) =>
    route.fulfill({ contentType: 'text/html', body: 'preview' }),
  );
  await page.route('**/api/v1/interview-rooms/**', (route) => {
    if (route.request().url().endsWith('/questions'))
      return route.fulfill({ json: { items: [] } });
    reads++;
    const person = structuredClone(interviewees[0]);
    // 같은 이름을 가진 두 파일 중 두 번째 파일만 갱신한다.
    person.portfolios[0] = { ...person.portfolios[1] };
    if (renew)
      person.portfolios[1] = {
        ...person.portfolios[1],
        url: renewedUrl,
        expiresAt: '2099-01-01T00:00:00Z',
      };
    return route.fulfill({ json: { items: joined ? [person] : [] } });
  });
  await joinWaitingRoomAs(page, 'interviewer', 600_000, undefined, (update) => {
    join = () => {
      joined = true;
      update(participants);
    };
  });
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await expect.poll(() => reads).toBe(1);
  const notice = page.getByRole('button', { name: '사전질문을 작성해 주세요' });
  await expect(notice).toHaveCount(0);
  await page.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
  await page.getByRole('button', { name: '상세보기' }).click();
  await expect(
    page.getByText('아직 질문을 작성할 면접자가 없어요.'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  join();
  await expect(notice).toBeVisible();
  const sheet = page.getByRole('dialog', { name: '작성한 질문지' });
  async function openFile() {
    await page.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
    await page.getByRole('button', { name: '상세보기' }).click();
    await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
    const files = sheet.getByRole('listitem').filter({ hasText: 'old.pdf' });
    await expect(files).toHaveCount(2);
    await files.nth(1).getByRole('button', { name: '열어보기' }).click();
  }
  await openFile();
  const file = page.getByRole('dialog', { name: 'old.pdf' });
  await expect(file.getByText(/서류를 다시 열어 주세요/)).toBeVisible();
  await file.getByRole('button', { name: '포트폴리오 닫기' }).click();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  renew = true;
  await openFile();
  await expect(file.locator('iframe')).toHaveAttribute('src', renewedUrl);
});

test('질문 의도의 줄바꿈을 막고 서버가 작성 마감을 알리면 저장 재시도를 멈춘다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  await mockDocuments(page);
  let puts = 0;
  await page.route('**/interviewees/7/questions', (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    puts++;
    return route.fulfill({ status: 409, json: { code: 'QUESTION_CLOSED' } });
  });
  await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  const notice = page.getByRole('button', { name: '사전질문을 작성해 주세요' });
  await notice.click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await editor.getByRole('button', { name: '+ 질문 추가하기' }).click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('협업 방식은요?');
  const intent = editor.getByRole('textbox', { name: '질문 의도' });
  await intent.fill('협업\n확인');
  await expect(intent).toHaveAttribute('aria-invalid', 'true');
  await expect(editor.getByText(/한 줄로 작성해 주세요/)).toBeVisible();
  await expect(
    editor.getByRole('button', { name: '저장', exact: true }),
  ).toBeDisabled();
  await page.waitForTimeout(800);
  expect(puts).toBe(0);
  await editor
    .getByRole('textbox', { name: /모범답변/ })
    .fill('첫 줄\n둘째 줄');
  await intent.fill('협업 확인');
  await expect(editor.getByRole('alert')).toContainText(
    '사전 질문 작성이 마감됐어요',
  );
  await expect(intent).toBeDisabled();
  await expect(editor.getByRole('button', { name: '다시 저장' })).toHaveCount(
    0,
  );
  await page.keyboard.press('Escape');
  await page
    .getByRole('dialog', { name: '사전 질문 작성이 마감됐어요' })
    .getByRole('button', { name: '대기실로 돌아가기' })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(notice).toHaveCount(0);
  expect(puts).toBe(1);
});

test('서류 갱신 중 면접자 순서가 바뀌어도 선택과 저장한 질문을 유지한다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reads = 0;
  const writes: string[] = [];
  await page.route('**/api/v1/interview-rooms/**', async (route) => {
    const id = route
      .request()
      .url()
      .match(/interviewees\/(\d+)\/questions$/)?.[1];
    if (!id) {
      reads++;
      return route.fulfill({
        json: {
          items:
            reads > 1
              ? [
                  interviewees[1],
                  {
                    ...interviewees[0],
                    coverLetters: [{ content: '갱신된 자기소개서' }],
                  },
                ]
              : interviewees,
        },
      });
    }
    if (route.request().method() === 'PUT') {
      writes.push(id);
      return route.fulfill({ json: route.request().postDataJSON() });
    }
    if (reads > 1) await pending;
    return route.fulfill({ json: { items: [] } });
  });
  await joinWaitingRoomAs(page, 'interviewer');
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await expect.poll(() => reads).toBe(2);
  await editor
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('갱신 중 저장한 질문');
  await editor.getByRole('textbox', { name: '질문 의도' }).fill('의도');
  await editor.getByRole('button', { name: '저장', exact: true }).click();
  await expect(editor.getByText('1/2명 완료')).toBeVisible();
  await editor.getByRole('button', { name: '+ 질문 추가하기' }).click();
  const draft = editor.getByRole('textbox', { name: '질문', exact: true });
  await draft.fill('미완성 초안');
  release();
  await expect(editor.getByText('갱신된 자기소개서')).toBeVisible();
  await expect(
    editor.getByRole('region', { name: '차분한 수달 서류' }),
  ).toBeVisible();
  await expect(draft).toHaveValue('미완성 초안');
  await expect(editor.getByText('1/2명 완료')).toBeVisible();
  await expect(editor.getByText('갱신 중 저장한 질문')).toBeVisible();
  expect(writes).toEqual(['7']);
});
