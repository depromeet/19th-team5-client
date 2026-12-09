import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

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
            room: { title: '디자인 면접', startsAt: '2026-12-08T10:00:00Z' },
            keywords: [],
            comments: [],
            questions: [
              {
                question: '어떤 경험이 있나요?',
                intent: '협업',
                answerGuide: '경험을 설명해 주세요.',
              },
            ],
            ticketBalance: 1,
          },
        })
      : route.fulfill({ status: 409, json: { code: 'RESULT_NOT_READY' } }),
  );
  await page.goto('/received-review?reservationId=112');
  await expect(
    page.getByText('피드백 집계 중이에요.', { exact: false }),
  ).toBeVisible();
  ready = true;
  await page.getByRole('button', { name: '다시 조회' }).click();
  await expect(
    page.getByRole('heading', { name: '디자인 면접' }),
  ).toBeVisible();
  await expect(page.getByText('면접권 1장')).toBeVisible();
  await page.getByText('어떤 경험이 있나요?').click();
  await expect(page.getByText('질문 의도 · 협업')).toBeVisible();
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
