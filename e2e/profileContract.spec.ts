import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

test('Member profile, experience, free-text letter and PDF follow the member contracts', async ({
  page,
}) => {
  const email = 'member@example.test';
  const profile = {
    email,
    nickname: '수달',
    avatarId: 1,
    careerLevel: 'UNDER_1Y',
    warningCount: 0,
    intervieweeCount: 3,
    interviewerCount: 2,
    createdAt: '2026-01-01T00:00:00Z',
  };
  const collections: Record<string, Record<string, unknown>[]> = {
    experiences: [],
    'cover-letters': [],
    portfolios: [],
  };
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/same key/i.test(message.text())) errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(`${String(response.status())} ${response.url()}`);
  });
  let downloads = 0;
  let uploaded = false;
  await page.route('https://example.test/upload', async (route) => {
    const req = route.request();
    expect(req.method()).toBe('PUT');
    expect(req.headers().authorization).toBeUndefined();
    expect(req.headers()['content-type']).toBe('application/pdf');
    expect(req.postDataBuffer()?.toString()).toBe('%PDF-1.7\n%%EOF');
    uploaded = true;
    await route.fulfill({ status: 200 });
  });
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test', expiresIn: 600 } });
    expect(request.headers().authorization).toBe('Bearer test');
    if (path === '/api/v1/reservations' && request.method() === 'GET')
      return route.fulfill({ json: { items: [] } });
    if (path.endsWith('/members/me')) {
      if (request.method() === 'PATCH') {
        expect(request.postDataJSON()).toEqual({
          avatarId: 2,
          careerLevel: 'OVER_3Y',
        });
        Object.assign(profile, request.postDataJSON());
      }
      return route.fulfill({ json: profile });
    }
    if (path.endsWith('/portfolios/1/complete')) {
      expect(uploaded).toBe(true);
      expect(request.method()).toBe('POST');
      collections.portfolios.push({
        id: 1,
        fileName: 'sample.pdf',
        sizeBytes: 14,
      });
      return route.abort();
    }
    const [, kind, id, file] =
      path
        .split('/members/me/')[1]
        ?.match(/^([^/]+)(?:\/(\d+)(?:\/(file))?)?$/) ?? [];
    const items = collections[kind];
    if (!items) throw new Error(`Unexpected request ${path}`);
    if (file) {
      downloads++;
      return route.fulfill({
        json: {
          url: 'https://example.test/sample.pdf',
          expiresAt: new Date(Date.now() + 300000).toISOString(),
        },
      });
    }
    if (request.method() === 'GET') return route.fulfill({ json: { items } });
    if (request.method() === 'DELETE') {
      expect(id).toBe('1');
      collections[kind] = [];
      return route.fulfill({ status: 204 });
    }
    if (kind === 'portfolios') {
      expect(request.postDataJSON()).toEqual({
        fileName: 'sample.pdf',
        sizeBytes: 14,
      });
      return route.fulfill({
        status: 201,
        json: {
          id: 1,
          upload: {
            url: 'https://example.test/upload',
            method: 'PUT',
            headers: { 'Content-Type': 'application/pdf' },
            expiresAt: new Date(Date.now() + 300000).toISOString(),
          },
        },
      });
    } else {
      const value = request.postDataJSON();
      if (kind === 'experiences')
        expect(value).toMatchObject({ startMonth: '2024-02', endMonth: null });
      if (kind === 'cover-letters')
        expect(Object.keys(value)).toEqual(['content']);
      if (request.method() === 'POST') items.push({ id: 1, ...value });
      else {
        expect(id).toBe('1');
        Object.assign(items[0], value);
      }
    }
    return route.fulfill({ status: id ? 200 : 201, json: items[0] });
  });
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
  await page.goto('/my-page');
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('button', { name: '비밀번호 변경' }),
  ).toBeDisabled();
  await dialog.getByLabel('아바타').selectOption('2');
  await dialog.getByLabel('경력').selectOption('OVER_3Y');
  await dialog.getByRole('button', { name: '저장하기' }).click();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText('3년 이상', { exact: true })).toBeVisible();
  await expect(page.getByText('면접자 3회 · 면접관 2회')).toBeVisible();
  const exp = page
    .locator('section')
    .filter({
      has: page.getByRole('heading', { name: '경험 · 경력', exact: true }),
    })
    .last();
  await expect(exp.getByLabel('경험 제목')).toBeVisible();
  await exp.getByLabel('경험 제목').fill('프로젝트');
  await exp.getByLabel('역할').fill('개발');
  await exp.getByLabel('시작 월').fill('2024-02');
  await exp.getByLabel('내용').fill('경험 설명');
  await exp.getByRole('button', { name: '저장' }).click();
  await exp.getByRole('button', { name: '수정' }).click();
  await exp.getByLabel('경험 제목').fill('수정한 경험');
  await exp.getByRole('button', { name: '저장' }).click();
  await expect(exp.getByText('수정한 경험')).toBeVisible();
  const letter = page
    .locator('section')
    .filter({
      has: page.getByRole('heading', { name: '자기소개서', exact: true }),
    })
    .last();
  await expect(letter.getByRole('textbox')).toBeVisible();
  const answer = page.getByRole('textbox', {
    name: '자기소개서',
    exact: true,
  });
  await answer.fill('가'.repeat(2001));
  await expect(answer).toHaveAttribute('aria-invalid', 'true');
  await expect(letter.getByRole('button', { name: '저장' })).toBeDisabled();
  await answer.fill('가'.repeat(2000));
  await expect(letter.getByRole('button', { name: '저장' })).toBeEnabled();
  await letter.getByLabel('자기소개서').fill('자유 내용');
  await letter.getByRole('button', { name: '저장' }).click();
  await expect(answer).toHaveValue('자유 내용');
  await expect(letter.getByText('작성 완료')).toBeVisible();
  await page.getByLabel('PDF 첨부').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\n%%EOF'),
  });
  await expect(page.getByText(/등록 여부를 확인할 수 없어요/)).toBeVisible();
  await expect(page.getByText(/sample\.pdf/)).toBeVisible();
  await page.reload();
  await expect(exp.getByText('수정한 경험')).toBeVisible();
  await exp.getByRole('button', { name: '삭제' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click();
  await expect(exp.getByRole('article')).toHaveCount(0);
  await page.reload();
  await expect(answer).toHaveValue('자유 내용');
  await expect(letter.getByRole('button', { name: /추가/ })).toHaveCount(0);
  await letter.getByRole('button', { name: '삭제' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('삭제했어요.')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: '자기소개서', exact: true }),
  ).toHaveCount(1);
  await expect(answer).toHaveCount(1);
  await expect(answer).toHaveValue('');
  await page.reload();
  await expect(answer).toBeEnabled();
  await expect(answer).toHaveValue('');
  collections['cover-letters'] = [
    { id: 1, content: '기존 소개서' },
    { id: 2, content: '다른 소개서' },
  ];
  await page.reload();
  await expect(answer).toHaveValue('기존 소개서');
  await letter.getByLabel('기존 자기소개서 선택').selectOption('1');
  await expect(answer).toHaveValue('다른 소개서');
  await expect(letter.getByRole('textbox')).toHaveCount(1);
  collections['cover-letters'] = [];
  await page.reload();
  await expect(answer).toBeEnabled();
  await page.route('https://example.test/sample.pdf', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'PDF' }),
  );
  await page.getByRole('button', { name: '다운로드' }).click();
  await expect(page).toHaveURL('https://example.test/sample.pdf');
  expect(downloads).toBe(1);
  await page.goBack();
  await page.getByRole('button', { name: '삭제', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click();
  await expect(page.getByText(/sample\.pdf/)).toHaveCount(0);
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route('**/api/v1/reservations?status=ATTENDED', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 701,
            role: 'INTERVIEWEE',
            status: 'ATTENDED',
            room: {
              id: 40,
              title: '참석한 디자인 면접',
              status: 'FINISHED',
              startsAt: new Date().toISOString(),
            },
          },
          {
            id: 702,
            role: 'INTERVIEWER',
            status: 'ATTENDED',
            room: {
              id: 41,
              title: '면접관 기록',
              status: 'FINISHED',
              startsAt: new Date().toISOString(),
            },
          },
        ],
      },
    }),
  );
  await page.route('**/api/v1/interview-rooms/41/evaluations', (route) =>
    route.fulfill({
      json: { deadline: new Date().toISOString(), interviewees: [] },
    }),
  );
  await page.route('**/api/v1/reservations/701/result', (route) =>
    route.fulfill({
      json: {
        room: {
          title: '참석한 디자인 면접',
          scheduleType: 'REGULAR',
          startsAt: new Date().toISOString(),
          startedAt: null,
          endedAt: new Date().toISOString(),
          durationMinutes: 0,
        },
        resultOpenedAt: new Date().toISOString(),
        interviewers: [],
        questions: [],
        intervieweeCount: 1,
        interviewerCount: 0,
        ticketBalance: 1,
      },
    }),
  );
  await page.getByRole('link', { name: '면접 기록', exact: true }).click();
  await expect(page.getByText('면접자로 참여')).toBeVisible();
  await expect(page.getByText('면접관 기록')).toHaveCount(0);
  await expect(page.getByText('면접관으로 참여')).toHaveCount(0);
  await page.getByRole('link', { name: /참석한 디자인 면접/ }).click();
  await expect(page).toHaveURL('/my-page/records/701');
  await expect(
    page.getByRole('heading', { name: '참석한 디자인 면접' }),
  ).toBeVisible();
  await expect(page.getByText('받은 피드백이 없어요')).toBeVisible();
  await expect(page.getByText(/· 0분$/)).toBeVisible();
  await page.route('**/api/v1/reservations/701/result', (route) =>
    route.fulfill({
      json: {
        room: {
          title: '참석한 디자인 면접',
          scheduleType: 'REGULAR',
          startsAt: new Date().toISOString(),
          startedAt: null,
          endedAt: new Date().toISOString(),
          durationMinutes: 17,
        },
        resultOpenedAt: new Date().toISOString(),
        interviewers: [
          {
            interviewerId: 801,
            liked: false,
            nickname: '첫 면접관',
            avatarId: 2,
            keywords: [
              {
                code: 'SPECIFIC_EXAMPLE',
                label: '구체적인 사례',
                type: 'GOOD',
              },
            ],
            comment: null,
          },
          {
            interviewerId: 802,
            liked: false,
            nickname: null,
            avatarId: null,
            keywords: [
              {
                code: 'LACKS_EVIDENCE',
                label: '근거가 부족해요',
                type: 'IMPROVEMENT',
              },
            ],
            comment: '두 번째 평가',
          },
          {
            interviewerId: 803,
            liked: false,
            nickname: null,
            avatarId: null,
            keywords: [],
            comment: '세 번째 평가',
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
    }),
  );
  await page.reload();
  await expect(page.getByText(/· 17분$/)).toBeVisible();
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByText('첫 면접관', { exact: true })).toBeVisible();
  await expect(
    panel.locator('img[src="/images/signup/girlProfile.png"]'),
  ).toBeVisible();
  await expect(panel.getByText('아직 받은 한 줄 평이 없어요.')).toBeVisible();
  await expect(page.getByText('구체적인 사례')).toBeVisible();
  await expect(
    panel.getByRole('listitem').filter({ hasText: 'Q1. 어떤 경험이 있나요?' }),
  ).toBeVisible();
  await expect(panel.locator('details')).toHaveCount(0);
  await page.getByRole('tab', { name: '면접관 B' }).click();
  await expect(page.getByText('두 번째 평가')).toBeVisible();
  // 탈퇴한 면접관은 닉네임이 없어 기본 이름으로 보여 준다.
  await expect(page.getByText('탈퇴한 면접관')).toBeVisible();
  await expect(page.getByText('근거가 부족해요')).toBeVisible();
  await expect(page.getByText('구체적인 사례')).toHaveCount(0);
  await page.getByRole('tab', { name: '면접관 C' }).click();
  await expect(panel.getByText('탈퇴한 면접관')).toBeVisible();
  await expect(
    panel.locator('img[src="/images/signup/boyProfile.png"]'),
  ).toBeVisible();
  await expect(panel.getByText('세 번째 평가')).toBeVisible();
  await expect(panel.getByText('두 번째 평가')).toHaveCount(0);
  await expect(page.getByText(/명이 체크했어요/)).toHaveCount(0);
  await expect(page.locator('audio')).toHaveCount(0);
  expect(errors).toEqual([]);
  await page.route('**/api/v1/reservations?status=ATTENDED', (route) =>
    route.fulfill({ status: 403, json: { code: 'FORBIDDEN' } }),
  );
  await page.getByRole('link', { name: '‹ 면접 기록' }).click();
  await expect(page.getByRole('alert')).toContainText(
    '면접 기록을 불러오지 못했어요.',
  );
  await expect(
    page.getByRole('link', { name: /참석한 디자인 면접/ }),
  ).toHaveCount(0);
});
