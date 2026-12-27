import { expect } from '@playwright/test';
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
  await expect(page.getByText('수달 · 미제출')).toBeVisible();

  for (const [status, notice] of [
    [403, '조회 권한이 없어요.'],
    [404, '면접 정보를 찾을 수 없어요.'],
  ] as const) {
    await page.route(`**/api/v1/reservations/${status}/result`, (route) =>
      route.fulfill({ status, json: {} }),
    );
    await page.goto(`/received-review?reservationId=${status}`);
    await expect(page.getByRole('status')).toContainText(notice);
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

for (const outcome of ['created', 'duplicate', 'closed'] as const) {
  test(`submits one evaluation and handles ${outcome}`, async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('moing:session', 'test'),
    );
    const deadline = new Date(Date.now() + 240_000).toISOString();
    let submitted = false;
    let posts = 0;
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
          },
        });
      expect(path).toBe('/api/v1/interview-rooms/31/evaluations');
      if (req.method() === 'GET')
        return route.fulfill({
          json: {
            deadline,
            interviewees: [
              { intervieweeId: 501, nickname: 'Candidate', submitted },
            ],
          },
        });
      expect(req.postDataJSON()).toEqual({
        intervieweeId: 501,
        goodKeywords: ['QUESTION_UNDERSTANDING'],
        improvementKeywords: ['ANSWER_STRUCTURE'],
        comment: null,
      });
      posts++;
      submitted = outcome !== 'closed';
      return outcome === 'created'
        ? route.fulfill({
            status: 201,
            json: { submittedCount: 1, totalCount: 1, ticketGranted: 1 },
          })
        : route.fulfill({
            status: 409,
            json: {
              code:
                outcome === 'closed'
                  ? 'EVALUATION_CLOSED'
                  : 'ALREADY_EVALUATED',
            },
          });
    });
    await page.goto('/write-review?roomId=31');
    await page.getByRole('button', { name: '평가 작성' }).click();
    await expect(page.getByRole('button', { name: '제출하기' })).toBeDisabled();
    await page.getByText('질문 이해', { exact: true }).click();
    await page.getByText('답변 구조화', { exact: true }).click();
    await page.getByRole('button', { name: '제출하기' }).click();
    await expect(page.getByRole('status')).toContainText(
      outcome === 'created'
        ? '면접권 1장'
        : outcome === 'duplicate'
          ? '이미 제출'
          : '제출 가능 시간',
    );
    if (submitted)
      await expect(page.getByText('Candidate · 제출 완료')).toBeVisible();
    expect(posts).toBe(1);
  });
}
