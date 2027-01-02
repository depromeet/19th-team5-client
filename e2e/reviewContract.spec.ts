import { expect, type Page } from '@playwright/test';
import { test } from './support/contract.ts';

function delayResponse() {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

test('Member retries pending results and reads room evaluation status', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
  await page.route('**/api/v1/auth/reissue', (route) =>
    route.fulfill({ json: { accessToken: 'test' } }),
  );
  await page.route('**/api/v1/members/me', (route) =>
    route.fulfill({
      json: {
        email: 'member@example.test',
        nickname: 'Member',
        avatarId: 1,
        careerLevel: 'UNDER_1Y',
        createdAt: '2026-12-01T00:00:00Z',
      },
    }),
  );
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  let ready = false;
  await page.route('**/api/v1/reservations/112/result', (route) =>
    ready
      ? route.fulfill({
          json: {
            room: {
              title: '디자인 면접',
              scheduleType: 'REGULAR',
              startsAt: '2026-12-08T10:00:00Z',
              startedAt: null,
              endedAt: '2026-12-08T10:50:00Z',
              durationMinutes: 30,
            },
            resultOpenedAt: '2026-12-08T11:00:00Z',
            interviewers: [
              {
                interviewerId: 701,
                liked: false,
                nickname: '단단한 곰',
                avatarId: 1,
                keywords: [
                  // label은 개발 임시값이라 화면은 code로 문구를 정한다.
                  {
                    code: 'SPECIFIC_EXAMPLE',
                    label: '임시 라벨',
                    type: 'GOOD',
                  },
                  { code: 'NONE', label: '없어요', type: 'IMPROVEMENT' },
                ],
                comment: '사례를 구체적으로 설명했어요.',
              },
            ],
            questions: [
              {
                questionId: '123',
                text: '어떤 경험이 있나요?',
                askedAt: '2026-12-08T10:25:00Z',
              },
            ],
            intervieweeCount: 1,
            interviewerCount: 0,
            ticketBalance: 1,
          },
        })
      : route.fulfill({ status: 409, json: { code: 'RESULT_NOT_READY' } }),
  );
  const likes: string[] = [];
  let failLike = true;
  await page.route('**/api/v1/reservations/112/likes/701', (route) => {
    likes.push(route.request().method());
    if (failLike) {
      failLike = false;
      return route.fulfill({ status: 500, json: {} });
    }
    return route.fulfill({ status: 204 });
  });
  const notReady = '아직 결과가 열리지 않았어요.';
  await page.goto('/received-review?reservationId=112');
  await expect(page.getByRole('status')).toContainText(notReady);
  await page.goto('/my-page/records/112');
  await expect(page.getByRole('status')).toContainText(notReady);
  await expect(page.getByText('내가 받은 질문')).toHaveCount(0);
  await page.goto('/received-review?reservationId=112');
  await expect(page.getByRole('status')).toContainText(notReady);
  ready = true;
  await page.getByRole('button', { name: '다시 조회' }).click();
  await expect(
    page.getByRole('heading', { name: '수고했어요! 결과를 확인해요' }),
  ).toBeVisible();
  await expect(page.getByText('12.08 (화) 19:00 · 면접자')).toBeVisible();
  await expect(page.getByText('구체적인 사례')).toBeVisible();
  await expect(page.getByText('임시 라벨')).toHaveCount(0);
  await expect(page.getByText('사례를 구체적으로 설명했어요.')).toBeVisible();
  // 면접관이 한 명이면 탭 없이 바로 보여 준다.
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByText('Q1. 어떤 경험이 있나요?')).toBeVisible();
  await expect(page.getByText('질문 의도')).toHaveCount(0);

  const like = page.getByRole('button', { name: '좋아요 보내기' });
  await like.click();
  await expect(page.getByRole('alert')).toHaveText(
    '좋아요를 보내지 못했어요. 다시 시도해 주세요.',
  );
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  expect(likes).toEqual(['PUT', 'PUT', 'DELETE']);

  await page.goto('/my-page/records/112');
  await expect(page.getByText('사례를 구체적으로 설명했어요.')).toBeVisible();
  await expect(page.getByText('구체적인 사례')).toBeVisible();
  await expect(page.getByText('Q1. 어떤 경험이 있나요?')).toBeVisible();
  await page.route('**/api/v1/interview-rooms/15/evaluations', (route) =>
    route.fulfill({
      json: {
        deadline: '2026-12-08T12:00:00Z',
        interviewees: [
          { intervieweeId: 42, nickname: '수달', submitted: false },
        ],
      },
    }),
  );
  await page.goto('/write-review?roomId=15');
  await expect(
    page.getByRole('region', { name: '수달', exact: true }),
  ).toBeVisible();

  for (const [status, notice] of [
    [403, '조회 권한이 없어요.'],
    [404, '면접 정보를 찾을 수 없어요.'],
  ] as const) {
    await page.route(`**/api/v1/reservations/${status}/result`, (route) =>
      route.fulfill({ status, json: {} }),
    );
    await page.goto(`/received-review?reservationId=${status}`);
    await expect(page.getByRole('alert')).toContainText(notice);
  }
});

test('keeps like requests across tabs and cancels stale result refreshes', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test' } });
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: 'Member',
          avatarId: 1,
          careerLevel: 'UNDER_1Y',
          createdAt: '2026-12-01T00:00:00Z',
        },
      });
    return route.fulfill({ json: { items: [], ticketBalance: 2 } });
  });
  const resultPath = '/api/v1/reservations/112/result';
  let refreshGate: Promise<void> | undefined;
  let liked = false;
  await page.route(`**${resultPath}`, async (route) => {
    const result = {
      room: {
        title: '디자인 면접',
        scheduleType: 'REGULAR',
        startsAt: '2026-12-08T10:00:00Z',
        startedAt: null,
        endedAt: '2026-12-08T10:50:00Z',
        durationMinutes: 30,
      },
      resultOpenedAt: '2026-12-08T11:00:00Z',
      interviewers: [
        {
          interviewerId: 701,
          liked,
          nickname: '단단한 곰',
          avatarId: 1,
          keywords: [],
          comment: null,
        },
        {
          interviewerId: 702,
          liked: false,
          nickname: '차분한 수달',
          avatarId: 2,
          keywords: [],
          comment: null,
        },
      ],
      questions: [],
      intervieweeCount: 1,
      interviewerCount: 0,
      ticketBalance: 2,
    };
    await refreshGate;
    await route.fulfill({ json: result });
  });
  const firstLike = delayResponse();
  const methods: string[] = [];
  await page.route('**/api/v1/reservations/112/likes/701', async (route) => {
    const method = route.request().method();
    methods.push(method);
    if (methods.length === 1) {
      await firstLike.promise;
      return route.fulfill({ status: 500, json: {} });
    }
    liked = method === 'PUT';
    return route.fulfill({ status: 204 });
  });
  const resultUrl = '/received-review?reservationId=112';
  await page.goto(resultUrl);
  const tab1 = page.getByRole('tab', { name: '면접관 1' });
  const tab2 = page.getByRole('tab', { name: '면접관 2' });
  const button = page.getByRole('button', { name: '좋아요 보내기' });
  const alert = page.getByRole('alert');
  const firstResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/likes/701') && response.status() === 500,
  );
  await button.click();
  try {
    await tab2.click();
    await expect(button).toBeEnabled();
    await tab1.click();
    await expect(button).toBeDisabled();
    await tab2.click();
  } finally {
    firstLike.release();
  }
  await firstResponse;
  await expect(alert).toHaveCount(0);
  await tab1.click();
  await expect(alert).toContainText('좋아요를 보내지 못했어요.');
  await expect(button).toHaveAttribute('aria-pressed', 'false');

  for (const pressed of ['true', 'false']) {
    const refresh = delayResponse();
    await page.getByRole('link', { name: '다른 면접 예약' }).click();
    await expect(page).toHaveURL(/\/(?:reservations|lobby\/booking)$/);
    await expect(
      page
        .getByRole('heading', { name: '오늘, 어떤 면접을 해볼까요?' })
        .or(page.getByRole('dialog', { name: /어느 역할로 참여해볼까요/ })),
    ).toBeVisible();
    refreshGate = refresh.promise;
    try {
      const requested = page.waitForRequest((request) =>
        request.url().endsWith(resultPath),
      );
      await page.goBack();
      await expect(page).toHaveURL(resultUrl);
      const staleRequest = await requested;
      const cancelled = page.waitForEvent(
        'requestfailed',
        (request) => request === staleRequest,
      );
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', pressed);
      await cancelled;
      await expect(alert).toHaveCount(0);
    } finally {
      refreshGate = undefined;
      refresh.release();
    }
    await expect(button).toHaveAttribute('aria-pressed', pressed);
  }
  expect(methods).toEqual(['PUT', 'PUT', 'DELETE']);
});

type Outcome =
  | 'lost'
  | 'created'
  | 'duplicate'
  | 'closed'
  | 'partial'
  | 'unscheduled';

async function openSheet(
  page: Page,
  outcome: Outcome,
  { fillKeywords = true, ambiguous = [] as string[] } = {},
) {
  await page.addInitScript((ambiguous) => {
    localStorage.setItem('moing:session', 'test');
    // 면접 중 남긴 메모는 같은 계정·면접방의 닉네임으로 이어 붙인다.
    localStorage.setItem(
      'moing:interview-memos:v1:["reader@example.test","31"]',
      JSON.stringify({
        savedAt: Date.now(),
        byNickname: {
          Candidate: {
            'common-2': {
              part: 'common',
              questionNumber: 2,
              title: '몰입했던 경험',
              text: '결론부터 말했음',
            },
          },
        },
        // 면접 중 닉네임이 겹친 면접자
        ambiguous,
      }),
    );
  }, ambiguous);
  const deadline = new Date(Date.now() + 240_000).toISOString();
  const submitted = new Set<number>();
  const posts: unknown[] = [];
  let failOnce = outcome === 'partial';
  const interviewees =
    outcome === 'partial'
      ? [
          { intervieweeId: 501, nickname: 'Candidate', avatarId: 1 },
          { intervieweeId: 502, nickname: 'Second', avatarId: 2 },
        ]
      : [{ intervieweeId: 501, nickname: 'Candidate', avatarId: 1 }];
  await page.route('**/api/v1/**', (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'token' } });
    expect(req.headers().authorization).toBe('Bearer token');
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'reader@example.test',
          nickname: 'Member',
          avatarId: 1,
          createdAt: deadline,
          ticketBalance: 3,
        },
      });
    if (path === '/api/v1/reservations')
      return route.fulfill({
        json: {
          items: [
            {
              id: 701,
              status: 'ATTENDED',
              role: 'INTERVIEWER',
              room: {
                id: 31,
                title: '인성면접',
                status: 'FINISHED',
                startsAt: '2026-11-20T05:00:00Z',
                endsAt: '2026-11-20T06:00:00Z',
              },
            },
          ],
        },
      });
    expect(path).toBe('/api/v1/interview-rooms/31/evaluations');
    if (req.method() === 'GET' && outcome === 'lost' && posts.length)
      return route.fulfill({ status: 503 });
    if (req.method() === 'GET')
      return route.fulfill({
        json: {
          // 시작 전 자유방은 마감이 정해지지 않았다.
          deadline: outcome === 'unscheduled' ? null : deadline,
          interviewees: interviewees.map((person) => ({
            ...person,
            submitted: submitted.has(person.intervieweeId),
          })),
        },
      });
    const body = req.postDataJSON();
    posts.push(body);
    if (outcome === 'lost') return route.fulfill({ status: 502 });
    if (outcome === 'closed')
      return route.fulfill({
        status: 409,
        json: { code: 'EVALUATION_CLOSED' },
      });
    if (outcome === 'duplicate') {
      submitted.add(body.intervieweeId);
      return route.fulfill({
        status: 409,
        json: { code: 'ALREADY_EVALUATED' },
      });
    }
    if (body.intervieweeId === 502 && failOnce) {
      failOnce = false;
      return route.fulfill({ status: 500, json: {} });
    }
    submitted.add(body.intervieweeId);
    return route.fulfill({
      status: 201,
      json: {
        submittedCount: submitted.size,
        totalCount: interviewees.length,
        ticketGranted: submitted.size === interviewees.length ? 1 : 0,
      },
    });
  });
  await page.goto('/write-review?roomId=31');
  if (outcome === 'unscheduled') return posts;
  for (const { nickname } of fillKeywords ? interviewees : []) {
    const section = page.getByRole('region', { name: nickname, exact: true });
    await section.getByText('구체적인 사례', { exact: true }).click();
    await section.getByText('근거가 부족해요', { exact: true }).click();
  }
  await page.getByRole('button', { name: '제출하기' }).click();
  await page
    .getByRole('dialog', { name: '평가를 모두 마쳤나요?' })
    .getByRole('button', { name: '제출하기' })
    .click();
  return posts;
}

const expectedBody = {
  goodKeywords: ['SPECIFIC_EXAMPLE'],
  improvementKeywords: ['LACKS_EVIDENCE'],
  comment: null,
};

test('shows the room, my memo and grants a ticket after submitting', async ({
  page,
}) => {
  const posts = await openSheet(page, 'created');
  const reward = page.getByRole('dialog', { name: /면접권 1장을 지급합니다/ });
  await expect(reward).toContainText(/지금 면접권\s*3장/);
  expect(posts).toEqual([{ intervieweeId: 501, ...expectedBody }]);
  // 로비는 다른 API를 부르므로 평가 API 검사를 거둔 뒤 이동만 확인한다.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await reward.getByRole('button', { name: '로비로 돌아가기' }).click();
  await expect(page).toHaveURL('/lobby');
});

test('shows the schedule and memos from the interview', async ({ page }) => {
  await openSheet(page, 'closed');
  await expect(page.getByText('11.20 (금) 14:00')).toBeVisible();
  await expect(page.getByText('면접관 · Member')).toBeVisible();
  const memos = page.getByRole('region', { name: 'Candidate 메모' });
  await expect(memos).toContainText('1부 Q2');
  await expect(memos).toContainText('몰입했던 경험');
  await expect(memos).toContainText('결론부터 말했음');
});

test('does not attach memos for a nickname shared during the interview', async ({
  page,
}) => {
  await openSheet(page, 'closed', { ambiguous: ['Candidate'] });
  await expect(page.getByText('면접 중에 남긴 메모가 없어요.')).toBeVisible();
  await expect(page.getByText('결론부터 말했음')).toHaveCount(0);
});

test('treats an already submitted evaluation as done', async ({ page }) => {
  await openSheet(page, 'duplicate');
  await expect(
    page.getByRole('dialog', { name: '피드백을 모두 제출했어요' }),
  ).toBeVisible();
});

test('keeps the sheet open when evaluations are not open yet', async ({
  page,
}) => {
  const posts = await openSheet(page, 'closed');
  await expect(page.getByRole('alert')).toContainText(
    '지금은 피드백을 제출할 수 없어요',
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(posts).toHaveLength(1);
});

test('locks submitted interviewees and retries only the failed one', async ({
  page,
}) => {
  const posts = await openSheet(page, 'partial');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: '1명의 피드백을 제출하지 못했어요' }),
  ).toHaveCSS('position', 'fixed');
  await expect(
    page
      .getByRole('region', { name: 'Candidate', exact: true })
      .getByText('제출 완료'),
  ).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Second', exact: true })
      .getByRole('alert'),
  ).toContainText('제출하지 못했어요');
  await page.getByRole('button', { name: '제출하기', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '제출하기' })
    .click();
  await expect(
    page.getByRole('dialog', { name: /면접권 1장을 지급합니다/ }),
  ).toBeVisible();
  expect(
    posts.map((body) => (body as { intervieweeId: number }).intervieweeId),
  ).toEqual([501, 502, 502]);
});

test('shows each interviewee with their own avatar', async ({ page }) => {
  await openSheet(page, 'partial');
  const portrait = (name: string) =>
    page.getByRole('region', { name, exact: true }).locator('img').first();
  await expect(portrait('Candidate')).toHaveAttribute(
    'src',
    '/images/signup/boyProfile.png',
  );
  await expect(portrait('Second')).toHaveAttribute(
    'src',
    '/images/signup/girlProfile.png',
  );
});

test('waits for the deadline before a free room starts', async ({ page }) => {
  const posts = await openSheet(page, 'unscheduled');
  await expect(page.getByText('아직 평가할 수 없어요.')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '제출하기' })).toHaveCount(0);
  expect(posts).toHaveLength(0);
});

test('strips control characters left in a saved draft before sending', async ({
  page,
}) => {
  // 탭을 거르기 전에 이 브라우저에 저장된 작성 중 평가표
  await page.addInitScript(() => {
    localStorage.setItem(
      'moing:feedback-drafts:v1:["reader@example.test","31"]',
      JSON.stringify({
        deadline: Date.now() + 600_000,
        drafts: {
          501: {
            strengths: ['SPECIFIC_EXAMPLE'],
            improvements: ['LACKS_EVIDENCE'],
            comment: '전달력\t좋아요',
          },
        },
      }),
    );
  });
  // 고치지 않고 그대로 내야 저장된 값이 제출 경로로 간다.
  const posts = await openSheet(page, 'created', { fillKeywords: false });
  await expect(
    page.getByRole('dialog', { name: /면접권 1장을 지급합니다/ }),
  ).toBeVisible();
  expect(posts).toEqual([
    { intervieweeId: 501, ...expectedBody, comment: '전달력 좋아요' },
  ]);
});

test('follows evaluations submitted in another tab when coming back', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('moing:session', 'test');
  });
  const deadline = new Date(Date.now() + 240_000).toISOString();
  let secondSubmitted = false;
  let evaluationReads = 0;
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'token' } });
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'reader@example.test',
          nickname: 'Member',
          avatarId: 1,
          createdAt: deadline,
          ticketBalance: 3,
        },
      });
    if (path === '/api/v1/reservations')
      return route.fulfill({ json: { items: [] } });
    // 로비가 부르는 다른 API는 이 검사와 관계없다.
    if (path !== '/api/v1/interview-rooms/31/evaluations')
      return route.fulfill({ status: 404, json: {} });
    evaluationReads++;
    return route.fulfill({
      json: {
        deadline,
        interviewees: [
          {
            intervieweeId: 501,
            nickname: 'Candidate',
            avatarId: 1,
            submitted: false,
          },
          {
            intervieweeId: 502,
            nickname: 'Second',
            avatarId: 2,
            submitted: secondSubmitted,
          },
        ],
      },
    });
  });
  await page.goto('/write-review?roomId=31');
  await expect(
    page.getByRole('region', { name: 'Second', exact: true }),
  ).toBeVisible();
  // 다른 탭에서 Second의 평가표를 낸 사이 이 탭은 로비에 다녀온다.
  secondSubmitted = true;
  await page.getByRole('button', { name: '로비로 돌아가기' }).click();
  await page
    .getByRole('dialog', { name: '피드백을 나중에 남길까요?' })
    .getByRole('button', { name: '로비로 가기' })
    .click();
  await expect(page).toHaveURL('/lobby');
  await expect(
    page.getByRole('heading', { name: '로비', exact: true }),
  ).toBeAttached();
  // 앱 안에서 돌아오면 이전 현황(캐시)으로 먼저 열고 다시 조회해 맞춘다.
  await page.goBack();
  await expect(page).toHaveURL('/write-review?roomId=31');
  await expect.poll(() => evaluationReads).toBeGreaterThan(1);
  await expect(
    page
      .getByRole('region', { name: 'Second', exact: true })
      .getByText('제출 완료'),
  ).toBeVisible();
  const first = page.getByRole('region', { name: 'Candidate', exact: true });
  await first.getByText('구체적인 사례', { exact: true }).click();
  await first.getByText('근거가 부족해요', { exact: true }).click();
  await page.getByRole('button', { name: '제출하기' }).click();
  await expect(
    page.getByRole('dialog', { name: '평가를 모두 마쳤나요?' }),
  ).toBeVisible();
});

test('keeps my drafts and adds an empty sheet for a newly added interviewee', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('moing:session', 'test');
  });
  const deadline = new Date(Date.now() + 240_000).toISOString();
  const candidate = {
    intervieweeId: 501,
    nickname: 'Candidate',
    avatarId: 1,
    submitted: false,
  };
  const added = {
    intervieweeId: 503,
    nickname: 'Added',
    avatarId: 2,
    submitted: false,
  };
  let interviewees = [candidate];
  let evaluationReads = 0;
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'token' } });
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'reader@example.test',
          nickname: 'Member',
          avatarId: 1,
          createdAt: deadline,
          ticketBalance: 3,
        },
      });
    if (path === '/api/v1/reservations')
      return route.fulfill({ json: { items: [] } });
    // 로비가 부르는 다른 API는 이 검사와 관계없다.
    if (path !== '/api/v1/interview-rooms/31/evaluations')
      return route.fulfill({ status: 404, json: {} });
    evaluationReads++;
    return route.fulfill({ json: { deadline, interviewees } });
  });
  await page.goto('/write-review?roomId=31');
  const first = page.getByRole('region', { name: 'Candidate', exact: true });
  await first.getByText('구체적인 사례', { exact: true }).click();
  // 로비에 다녀오는 사이 평가할 면접자가 한 명 늘었다.
  interviewees = [candidate, added];
  await page.getByRole('button', { name: '로비로 돌아가기' }).click();
  await page
    .getByRole('dialog', { name: '피드백을 나중에 남길까요?' })
    .getByRole('button', { name: '로비로 가기' })
    .click();
  await expect(page).toHaveURL('/lobby');
  await expect(
    page.getByRole('heading', { name: '로비', exact: true }),
  ).toBeAttached();
  await page.goBack();
  await expect(page).toHaveURL('/write-review?roomId=31');
  await expect.poll(() => evaluationReads).toBeGreaterThan(1);
  const second = page.getByRole('region', { name: 'Added', exact: true });
  await expect(second).toBeVisible();
  await expect(
    second.getByLabel('구체적인 사례', { exact: true }),
  ).not.toBeChecked();
  await expect(
    first.getByLabel('구체적인 사례', { exact: true }),
  ).toBeChecked();
});

test('제출 후 현황 조회까지 실패하면 기존 평가표를 유지하고 재전송을 보류한다', async ({
  page,
}) => {
  const posts = await openSheet(page, 'lost');
  await expect(
    page.getByText(/1명의 피드백을 제출하지 못했어요/),
  ).toBeVisible();
  await page.getByRole('button', { name: '제출하기', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '제출하기' })
    .click();
  await expect(page.getByText(/제출 현황을 확인하지 못했어요/)).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Candidate', exact: true }),
  ).toBeVisible();
  expect(posts).toHaveLength(1);
});
