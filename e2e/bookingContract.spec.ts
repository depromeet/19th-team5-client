import { expect } from '@playwright/test';
import { test } from './support/contract.ts';

test('Books a server room, shows the schedule, and cancels by reservation ID', async ({
  page,
}) => {
  const room = {
    id: 31,
    title: 'Contract room',
    startsAt: '2026-12-13T11:00:00Z',
    endsAt: '2026-12-13T11:30:00Z',
    status: 'OPEN',
    myReservationId: null,
    seats: {
      INTERVIEWER: { remaining: 1, total: 2 },
      INTERVIEWEE: { remaining: 1, total: 2 },
    },
  };
  const reservation = {
    id: 501,
    status: 'RESERVED',
    role: 'INTERVIEWEE',
    room,
    cancelableUntil: '2026-12-13T10:00:00Z',
    waitingRoomOpensAt: '2026-12-13T10:45:00Z',
  };
  let questions: { question: string; intent: string }[] = [];
  let documentsUnavailable = false;
  let includeActivityLevel = false;
  let booked = false;
  let conflict = true;
  let posts = 0;
  let deletes = 0;
  const unexpected: string[] = [];
  page.on('pageerror', (e) => unexpected.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/409|503|WebGL/i.test(m.text()))
      unexpected.push(m.text());
  });
  await page.clock.setFixedTime(new Date('2026-12-13T00:00:00Z'));
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'sample' } });
    expect(req.headers().authorization).toBe('Bearer sample');
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: '회원',
          avatarId: 1,
          createdAt: '2026-12-01T00:00:00Z',
          ticketBalance: booked ? 1 : 2,
        },
      });
    if (documentsUnavailable && path.endsWith('/31/interviewees'))
      return route.fulfill({ status: 503, json: {} });
    if (path.endsWith('/31/interviewees'))
      return route.fulfill({
        json: {
          items: [
            {
              intervieweeId: 97,
              nickname: '수달',
              careerLevel: 'UNDER_1Y',
              ...(includeActivityLevel && {
                activityLevel: {
                  current: 2,
                  name: 'Level 2',
                  next: 3,
                  interviewsToNext: 5,
                },
              }),
              experiences: [],
              coverLetters: [{ content: '디자인 경험' }],
              portfolios: [
                {
                  fileName: 'sample.pdf',
                  downloadUrl: 'https://example.test/file',
                  expiresAt: '2020-01-01T00:00:00Z',
                },
              ],
            },
          ],
        },
      });
    if (path.endsWith('/31/interviewees/97/questions')) {
      if (req.method() === 'PUT') questions = req.postDataJSON().items;
      return route.fulfill({ json: { items: questions } });
    }
    if (path.endsWith('/interview-rooms'))
      return route.fulfill({
        json: { items: [{ ...room, myReservationId: booked ? 501 : null }] },
      });
    if (path.endsWith('/reservations') && req.method() === 'GET')
      return route.fulfill({ json: { items: booked ? [reservation] : [] } });
    if (path.endsWith('/reservations') && req.method() === 'POST') {
      posts++;
      expect(req.postDataJSON()).toEqual({ roomId: 31, role: 'INTERVIEWEE' });
      if (conflict) {
        conflict = false;
        return route.fulfill({
          status: 409,
          json: { code: 'PROFILE_INCOMPLETE' },
        });
      }
      booked = true;
      return route.fulfill({ status: 201, json: reservation });
    }
    if (path.endsWith('/reservations/501') && req.method() === 'DELETE') {
      booked = false;
      deletes++;
      return route.fulfill({ status: 204 });
    }
    unexpected.push(path);
    return route.abort();
  });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('moing:session', 'test');
    localStorage.setItem('moing:lobby-tour:member@example.test', '1');
  });
  await page.goto('/reservations/rooms/31');
  await expect(page).toHaveURL('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  const book = page
    .getByRole('table')
    .getByRole('button', { name: '예약하기' });
  const confirm = page
    .getByRole('dialog')
    .last()
    .getByRole('button', { name: '예약하기', exact: true });
  await book.click();
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('마이페이지');
  await expect(
    page.getByRole('link', { name: '작성하러 가기' }),
  ).toHaveAttribute('href', '/my-page');
  await page.getByRole('dialog').getByRole('button', { name: '닫기' }).click();
  await book.click();
  await confirm.click();
  await expect(page.getByRole('dialog').last()).toContainText(
    '면접 예약이 완료됐어요',
  );
  await page.getByRole('button', { name: '내 예약 보기' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
  await expect(page.getByRole('banner')).toContainText('1장');
  await page.goto('/lobby');
  await page.getByRole('button', { name: /예약된 면접 펼치기/ }).click();
  await expect(
    page.getByRole('heading', { name: new RegExp(room.title) }),
  ).toBeVisible();
  await page.getByRole('button', { name: '예약 상세보기' }).click();
  await page.getByRole('button', { name: '예약 취소' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '취소하기' })
    .click();
  await expect(page.getByText('예약된 면접이 없습니다')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('2장');
  reservation.role = 'INTERVIEWER';
  booked = true;
  await page.clock.setFixedTime(new Date('2026-12-13T09:59:00Z'));
  await page.goto('/reservations/rooms/31/preparation');
  await expect(page.getByText(/사전 질문 작성 시간이 아니에요/)).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'));
  await page.goto('/reservations/mine');
  await page.getByRole('link', { name: '면접 준비' }).click();
  await expect(page.getByText('디자인 경험')).toBeVisible();
  await page.getByRole('button', { name: '질문 추가' }).click();
  await page.getByLabel('질문', { exact: true }).fill('어떤 경험이 있나요?');
  await page.getByRole('link', { name: '내 예약', exact: true }).last().click();
  await page.getByRole('button', { name: '계속 작성' }).click();
  documentsUnavailable = true;
  await page.getByRole('button', { name: 'sample.pdf 링크 갱신' }).click();
  await expect(page.getByRole('alert')).toContainText(
    '서류를 불러오지 못했어요.',
  );
  await expect(page.getByLabel('질문', { exact: true })).toHaveValue(
    '어떤 경험이 있나요?',
  );
  documentsUnavailable = false;
  await page.getByRole('button', { name: '다시 조회' }).click();
  await page.getByLabel('의도', { exact: true }).fill('협업 경험');
  await expect(page.getByText('저장했어요.')).toBeVisible();
  expect(questions).toEqual([
    { question: '어떤 경험이 있나요?', intent: '협업 경험' },
  ]);
  includeActivityLevel = true;
  await page.reload();
  await expect(page.getByText('Level 2', { exact: true })).toBeVisible();
  await expect(page.getByLabel('의도', { exact: true })).toHaveValue(
    '협업 경험',
  );
  expect({ posts, deletes, unexpected }).toEqual({
    posts: 2,
    deletes: 1,
    unexpected: [],
  });

  await page.route('**/31/interviewees', (route) =>
    route.fulfill({ status: 403, json: { code: 'DOCUMENTS_NOT_OPEN' } }),
  );
  await page.getByRole('button', { name: 'sample.pdf 링크 갱신' }).click();
  await expect(page.getByRole('alert')).toContainText(
    '서류 열람 시간이 아니에요.',
  );
  await expect(page.getByText('디자인 경험')).toHaveCount(0);

  await page.unroute('**/31/interviewees');
  await page.reload();
  await page.getByLabel('질문', { exact: true }).fill('마감 직전 미저장 변경');
  await page.clock.setFixedTime(new Date(reservation.waitingRoomOpensAt));
  await expect(page.getByText(/사전 질문 작성 시간이 아니에요/)).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  expect(questions[0].question).toBe('어떤 경험이 있나요?');
  await page.reload();
  await expect(page.getByRole('button', { name: '질문 추가' })).toHaveCount(0);
  await page.getByRole('link', { name: '내 예약', exact: true }).last().click();
  await expect(page.getByRole('link', { name: '대기실 입장' })).toBeVisible();
  await expect(page.getByRole('link', { name: '면접 준비' })).toHaveCount(0);
});
