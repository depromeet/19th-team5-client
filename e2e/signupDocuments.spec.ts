import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import {
  chooseAvatar,
  mockVerification,
  submitSignup,
} from './support/signup.ts';

test('retries an interrupted signup without duplicating saved documents', async ({
  page,
}) => {
  const email = 'member@example.test';
  const member = {
    email,
    nickname: null,
    avatarId: null,
    careerLevel: null,
    createdAt: '2026-01-01T00:00:00Z',
  };
  const documents: Record<string, object[]> = {
    experiences: [],
    'cover-letters': [],
  };
  const requests: string[] = [];
  const pdf = Buffer.from('%PDF-1.7 new');
  const portfolios = [{ id: 1, fileName: 'sample.pdf', sizeBytes: pdf.length }];
  let uploads = 0;
  await page.route('https://storage.example.test/*', (route) => {
    const request = route.request();
    expect(request.headers().authorization).toBeUndefined();
    if (request.method() === 'PUT') {
      expect(request.postDataBuffer()).toEqual(pdf);
      uploads++;
      return route.fulfill({ status: 200 });
    }
    return route.fulfill({
      body: request.url().endsWith('/1') ? Buffer.from('%PDF-1.7 old') : pdf,
    });
  });
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/signup') || path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test' } });
    expect(req.headers().authorization).toBe('Bearer test');
    if (path.endsWith('/members/me')) return route.fulfill({ json: member });
    if (path.endsWith('/onboarding')) {
      requests.push('onboarding');
      return route.fulfill({ json: { ...member, ...req.postDataJSON() } });
    }
    const kind = path.slice('/api/v1/members/me/'.length);
    const expiresAt = new Date(Date.now() + 60000).toISOString();
    if (kind === 'portfolios') {
      if (req.method() === 'GET')
        return route.fulfill({ json: { items: portfolios } });
      return route.fulfill({
        json: {
          id: 2,
          upload: {
            url: 'https://storage.example.test/2',
            method: 'PUT',
            headers: {},
            expiresAt,
          },
        },
      });
    }
    if (kind === 'portfolios/2/complete') {
      portfolios.push({ ...portfolios[0], id: 2 });
      return route.abort();
    }
    if (kind.endsWith('/file'))
      return route.fulfill({
        json: {
          url: `https://storage.example.test/${kind.split('/')[1]}`,
          expiresAt,
        },
      });
    const items = documents[kind];
    expect(items).toBeDefined();
    if (req.method() === 'GET') return route.fulfill({ json: { items } });
    expect(req.method()).toBe('POST');
    const data = req.postDataJSON();
    if (kind === 'experiences')
      expect(data).toEqual({
        title: '공모전',
        role: '개발',
        description: '팀 프로젝트',
        startMonth: '2025-03',
        endMonth: '2025-06',
      });
    else expect(data).toEqual({ content: '협업 경험' });
    if (kind === 'cover-letters' && !requests.includes(kind)) {
      requests.push(kind);
      return route.fulfill({ status: 503, json: {} });
    }
    const saved = { ...data, id: items.length + 1 };
    items.push(saved);
    requests.push(kind);
    // The server committed the letter, but the client never received its response.
    if (kind === 'cover-letters') return route.abort();
    return route.fulfill({ status: 201, json: saved });
  });
  await mockVerification(page, email);
  await page.goto('/signup');
  await submitSignup(page, email);
  await chooseAvatar(page);
  await page.getByRole('textbox', { name: '경험 제목' }).fill('공모전');
  await page.getByRole('textbox', { name: '시작' }).fill('2025.03');
  await page.getByRole('textbox', { name: '종료' }).fill('2025.06');
  await page.getByRole('textbox', { name: '역할' }).fill('개발');
  await page.getByRole('textbox', { name: '내용' }).fill('팀 프로젝트');
  await page
    .getByRole('textbox', { name: '자기소개서', exact: true })
    .fill('협업 경험');
  await page.locator('input[type=file]').setInputFiles({
    name: 'sample.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  await expect(page.getByText('sample.pdf', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: '신입', exact: true }).press('Space');
  await page.getByRole('button', { name: '등록하고 시작하기' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '등록하기' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog).toHaveAccessibleName('출입증을 발급하지 못했어요');
  await expect(dialog.getByRole('button', { name: '닫기' })).toBeEnabled();
  expect(requests).toEqual(['experiences', 'cover-letters']);
  await dialog.getByRole('button', { name: '다시 시도' }).click();
  await expect.poll(() => documents['cover-letters'].length).toBe(1);
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: '다시 시도' }).click();
  await expect.poll(() => portfolios.length).toBe(2);
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: '다시 시도' }).click();
  await expect(page).toHaveURL('/signup/pass');
  expect(uploads).toBe(1);
  expect(requests).toEqual([
    'experiences',
    'cover-letters',
    'cover-letters',
    'onboarding',
  ]);
});
