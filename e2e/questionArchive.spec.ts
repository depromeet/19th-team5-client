import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

test('shows the member archive by period and recovers from a denied request', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (
      ['warning', 'error'].includes(message.type()) &&
      !message.text().includes('403')
    )
      errors.push(message.text());
  });
  const startsAt = Date.now() + 30 * 60_000;
  const reservation = {
    id: 10,
    role: 'INTERVIEWER',
    status: 'RESERVED',
    room: {
      id: 19,
      title: 'Upcoming',
      scheduleType: 'REGULAR',
      status: 'LOCKED',
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(startsAt + 50 * 60_000).toISOString(),
      intervieweeSeats: { total: 2, remaining: 1 },
      interviewerSeats: { total: 2, remaining: 1 },
    },
    waitingRoomOpensAt: new Date(startsAt).toISOString(),
    cancelableUntil: new Date(startsAt - 60 * 60_000).toISOString(),
  };
  let deny = true;
  await page.route('**/api/v1/**', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'member-token' } });
    expect(request.headers().authorization).toBe('Bearer member-token');
    if (url.pathname.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'archive@example.test',
          nickname: 'Member',
          avatarId: 1,
          careerLevel: 'UNDER_1Y',
          createdAt: '2026-01-01T00:00:00Z',
        },
      });
    if (url.pathname.endsWith('/reservations'))
      return route.fulfill({
        json: {
          items: [reservation],
        },
      });
    expect(url.pathname).toBe('/api/v1/members/me/questions');
    const months = url.searchParams.get('months');
    if (months === '12') return route.fulfill({ json: { groups: [] } });
    if (months === '1' && deny) return route.fulfill({ status: 403, json: {} });
    if (months === '6') {
      const card = {
        question: '협업 사례',
        intent: '과정',
        answerGuide: '목표와 결과',
      };
      return route.fulfill({
        json: {
          groups: [
            {
              roomId: 20,
              startsAt: '2026-12-15T12:00:00Z',
              questions: [card, card],
            },
          ],
        },
      });
    }
    expect(['1', '3']).toContain(months);
    const question = {
      question: 'Describe a project',
      intent: 'Collaboration',
      answerGuide: null,
    };
    return route.fulfill({
      json: {
        groups: [
          {
            roomId: 19,
            startsAt: '2026-12-15T12:00:00Z',
            intervieweeLabel: 'Candidate A',
            questions: [question, question],
          },
          {
            roomId: 21,
            startsAt: null,
            intervieweeLabel: 'Candidate B',
            questions: [
              { question: '갈등을 해결한 경험', intent: '소통 방식' },
            ],
          },
        ],
      },
    });
  });
  await page.goto('/my-page/questions');
  await expect(page.getByText(/Candidate A/)).toBeVisible();
  await expect(
    page.getByText('26.12.15 (화) 21:00 · Candidate A · 2개'),
  ).toBeVisible();
  await expect(page.getByText('자유방 · Candidate B · 1개')).toBeVisible();
  await page.getByText('갈등을 해결한 경험').click();
  await expect(page.getByText('소통 방식')).toBeVisible();
  await expect(
    page.getByText('사전 질문은 대기실 입장 후 작성할 수 있어요.'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: '질문 카드 만들기' }),
  ).toHaveCount(0);
  await page
    .locator('summary')
    .filter({ hasText: /Q2\s*Describe a project/ })
    .click();
  await expect(page.getByText(/Collaboration/).last()).toBeVisible();
  await expect(page.getByText(/모범 답변 방향/)).toHaveCount(0);
  const period = page.getByRole('button', { name: /조회 기간/ });
  await expect(period).toHaveText('최근 3개월');
  await period.click();
  await expect(page.getByRole('option')).toHaveText([
    '최근 1개월',
    '최근 3개월',
    '최근 6개월',
    '최근 12개월',
  ]);
  const selected = page.getByRole('option', { selected: true });
  await expect(selected).toHaveText('최근 3개월');
  await selected.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(period).toHaveText('최근 6개월');
  await expect(page.getByText('26.12.15 (화) 21:00 · 2개')).toBeVisible();
  const cards = page.locator('summary').filter({ hasText: '협업 사례' });
  await cards.first().click();
  await cards.last().click();
  await expect(page.locator('details[open]')).toHaveCount(2);
  await expect(page.getByText('목표와 결과').last()).toBeVisible();
  await period.click();
  await page.getByRole('option', { name: '최근 12개월' }).click();
  await expect(page.getByText('보관된 질문이 없어요.')).toBeVisible();
  await period.click();
  await page.getByRole('option', { name: '최근 1개월' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText(/Candidate A/)).toHaveCount(0);
  deny = false;
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByText(/Candidate A/)).toBeVisible();
  expect(errors).toEqual([]);
});
