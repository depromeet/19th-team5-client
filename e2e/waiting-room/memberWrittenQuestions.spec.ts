import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

const participants = [
  {
    participantId: 'interviewer',
    nickname: 'Interviewer',
    avatar: '1',
    role: 'INTERVIEWER',
    ready: false,
    state: 'CONNECTED',
  },
  {
    participantId: 'candidate',
    nickname: 'Candidate',
    avatar: '2',
    role: 'INTERVIEWEE',
    ready: false,
    state: 'CONNECTED',
  },
];

/** 면접 준비에서 저장한 서류와 질문. 자기소개서는 서버처럼 제목 없이 본문만 온다. */
const interviewees = [
  {
    intervieweeId: 7,
    nickname: '차분한 수달',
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
        downloadUrl: 'https://files.example.test/portfolio.pdf',
        expiresAt: '2099-01-01T00:00:00Z',
      },
      {
        fileName: 'old.pdf',
        downloadUrl: 'https://files.example.test/old.pdf',
        expiresAt: '2000-01-01T00:00:00Z',
      },
    ],
  },
  {
    intervieweeId: 9,
    nickname: '단단한 곰',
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
async function joinWaitingRoomAs(page: Page, participantId: string) {
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      const now = Date.now();
      send('room.joined', { participantId });
      send('room.participants', { participants });
      send('interview.state', {
        stage: 'WAITING',
        seatedParticipantIds: [],
        serverTime: new Date(now).toISOString(),
        stageEndTime: new Date(now + 600_000).toISOString(),
      });
    });
  });
}

/** 면접 준비 API를 대신한다. 부른 경로를 기록해 언제 불렀는지 확인한다. */
async function mockDocuments(page: Page, status = 200) {
  const requested: string[] = [];
  await page.route('**/api/v1/interview-rooms/**', (route) => {
    const path = new URL(route.request().url()).pathname;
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

test('실시간 대기실에서 기존 질문을 보존하고 면접자별 한도까지 추가한다', async ({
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
    }

    // 면접관: 버튼을 누르기 전에는 서류를 부르지 않는다.
    const requested = await mockDocuments(interviewer);
    await joinWaitingRoomAs(interviewer, 'interviewer');
    await interviewer.goto('/interviews/31/waiting-room');
    const open = interviewer.getByRole('button', {
      name: '작성한 질문지 보기',
    });
    await expect(open).toBeVisible();
    expect(requested).toEqual([]);
    await open.click();
    const sheet = interviewer.getByRole('dialog', { name: '작성한 질문지' });
    await expect(sheet).toBeVisible();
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
    await expect(sheet.getByText('3년 이상', { exact: true })).toBeVisible();
    await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
    await expect(
      sheet.getByText('단단한 곰가 이력서,포트폴리오를 등록하지 않았어요'),
    ).toBeVisible();
    await sheet.getByRole('tab', { name: '자기소개서' }).click();
    await sheet.getByRole('button', { name: '질문 추가' }).click();
    const input = sheet.getByRole('textbox', { name: '질문', exact: true });
    await input.fill('첫 프로젝트의 목표는 무엇이었나요?');
    const first = {
      question: '첫 프로젝트의 목표는 무엇이었나요?',
      intent: '',
      answerGuide: null,
    };
    const external = {
      ...first,
      question: '그 목표는 누가 정했나요?',
      intent: '협업 방식',
    };
    const last = { ...first, question: '목표를 달성했나요?' };
    let stored: (typeof first)[] = [];
    const writes: (typeof stored)[] = [];
    await interviewer.route('**/interviewees/9/questions', (route) => {
      if (route.request().method() === 'PUT') {
        const { items } = route.request().postDataJSON();
        writes.push(items);
        if (writes.length === 1)
          return route.fulfill({ status: 503, json: {} });
        stored = items;
      }
      return route.fulfill({ json: { items: stored } });
    });
    const save = sheet.getByRole('button', { name: '저장', exact: true });
    await save.click();
    await expect(sheet.getByRole('alert')).toContainText('다시 저장');
    await expect(input).toHaveValue(first.question);
    await save.click();
    await expect(
      sheet
        .getByRole('region', { name: '단단한 곰에게 물어볼 질문 1개' })
        .getByRole('listitem'),
    ).toHaveText(`1${first.question}`);
    expect(writes).toEqual([[first], [first]]);
    const add = sheet.getByRole('button', { name: '질문 추가' });
    await add.click();
    await input.fill(last.question);
    // 편집 중 다른 화면에서 추가한 질문도 기존 목록에서 사라지면 안 된다.
    stored = [first, external];
    await save.click();
    await expect(add).toBeDisabled();
    await expect(sheet.getByText(external.question)).toBeVisible();
    await expect(sheet.getByText(last.question)).toBeVisible();
    expect(writes[2]).toEqual([first, external, last]);

    await sheet.getByRole('button', { name: '차분한 수달로 변경' }).click();
    await add.click();
    await input.fill('이미 가득 찬 목록에는 저장하지 않는 질문');
    await interviewer.route('**/interviewees/7/questions', (route) => {
      expect(route.request().method()).toBe('GET');
      return route.fulfill({
        json: { items: [questions['7'][0], external, last] },
      });
    });
    await save.click();
    await expect(add).toBeDisabled();
    await expect(sheet.getByRole('alert')).toContainText('추가하지 못했어요');
    await expect(sheet.getByRole('textbox')).toHaveCount(0);
    await interviewer.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    // 서류 열람 시간이 아니면 이유를 알리고 다시 조회할 수 있다.
    await mockDocuments(closed, 409);
    await joinWaitingRoomAs(closed, 'interviewer');
    await closed.goto('/interviews/31/waiting-room');
    await closed.getByRole('button', { name: '작성한 질문지 보기' }).click();
    await expect(closed.getByRole('alert')).toContainText(
      '서류 열람 시간이 아니에요.',
    );
    await expect(
      closed.getByRole('button', { name: '다시 조회' }),
    ).toBeVisible();

    // 면접자에게는 작성한 질문지가 없다.
    await joinWaitingRoomAs(candidate, 'candidate');
    await candidate.goto('/interviews/31/waiting-room');
    await expect(
      candidate.getByRole('heading', { name: '대기 중' }),
    ).toBeVisible();
    await expect(
      candidate.getByRole('button', { name: '작성한 질문지 보기' }),
    ).toHaveCount(0);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
