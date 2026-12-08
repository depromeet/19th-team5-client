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
    createdAt: '2026-01-01T00:00:00Z',
  };
  const collections: Record<string, Record<string, unknown>[]> = {
    experiences: [],
    'cover-letters': [],
    portfolios: [],
  };
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(`${String(response.status())} ${response.url()}`);
  });
  let downloads = 0;
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test', expiresIn: 600 } });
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
          downloadUrl: 'https://example.test/sample.pdf',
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
      expect(request.headers()['content-type']).toContain(
        'multipart/form-data; boundary=',
      );
      expect(request.postDataBuffer()?.toString()).toContain(
        'name="file"; filename="sample.pdf"',
      );
      items.push({ id: 1, fileName: 'sample.pdf', sizeBytes: 14 });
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
  await page.goto('/');
  await page.evaluate(async (email) => {
    sessionStorage.setItem(
      'moing:mock:auth-session:v2',
      JSON.stringify({ email }),
    );
    localStorage.setItem('moing:session', 'test');
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('moing:mock:signup', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('progress');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('progress', 'readwrite');
        tx.objectStore('progress').put(
          {
            pass: {
              nickname: '수달',
              avatar: 'boy',
              issuedAt: Date.now(),
              progress: {
                level: 1,
                interviewCount: 0,
                ticketCount: 2,
                noShowCount: 0,
                noShowLimit: 2,
              },
            },
          },
          email,
        );
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  }, email);
  await page.goto('/my-page');
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('아바타').selectOption('2');
  await dialog.getByLabel('경력').selectOption('OVER_3Y');
  await dialog.getByRole('button', { name: '저장하기' }).click();
  await expect(page.getByText(`${email} · 3년 이상`)).toBeVisible();
  const exp = page
    .locator('section')
    .filter({
      has: page.getByRole('heading', { name: '경험 · 경력', exact: true }),
    })
    .last();
  await exp.getByRole('button', { name: '경험 추가' }).click();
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
  await letter.getByRole('button', { name: '자기소개서 추가' }).click();
  await letter.getByLabel('자기소개서 내용').fill('자유 내용');
  await letter.getByRole('button', { name: '저장' }).click();
  await expect(letter.getByText('자유 내용')).toBeVisible();
  await page.getByLabel('PDF 첨부').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\n%%EOF'),
  });
  await expect(page.getByText(/sample\.pdf/)).toBeVisible();
  await page.reload();
  await expect(exp.getByText('수정한 경험')).toBeVisible();
  for (const section of [exp, letter]) {
    await section.getByRole('button', { name: '삭제' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: '삭제' })
      .click();
    await expect(section.getByRole('article')).toHaveCount(0);
  }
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
              startsAt: new Date().toISOString(),
            },
          },
        ],
      },
    }),
  );
  await page.route('**/api/v1/reservations/701/result', (route) =>
    route.fulfill({
      json: {
        room: {
          title: '참석한 디자인 면접',
          startsAt: new Date().toISOString(),
        },
        keywords: [],
        comments: [],
        questions: [],
        activityLevel: { current: 1, name: '새싹' },
        ticketBalance: 1,
      },
    }),
  );
  await page.getByRole('link', { name: '면접 기록', exact: true }).click();
  await expect(page.getByText('면접관 기록')).toHaveCount(0);
  await page.getByRole('link', { name: /참석한 디자인 면접/ }).click();
  await expect(page).toHaveURL('/my-page/records/701');
  await expect(
    page.getByRole('heading', { name: '참석한 디자인 면접' }),
  ).toBeVisible();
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
