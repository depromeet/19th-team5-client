import { expect } from '@playwright/test';
import { test } from './support/account.ts';
import {
  issueVisitorPass,
  skipLobbyTour,
  submitSignup,
} from './support/signup.ts';

test('opens My Page from the lobby and persists avatar changes', async ({
  page,
}) => {
  await issueVisitorPass(page);
  await page.goto('/lobby');
  await skipLobbyTour(page);
  await page.getByRole('link', { name: '마이페이지' }).click();
  await expect(
    page.getByRole('heading', { name: '내 정보', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  await page.getByLabel('아바타').selectOption('2');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '저장하기' })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('link', { name: '면접 스케줄' }).click();
  await expect(page).toHaveURL('/my-page/schedule');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  await page.getByRole('link', { name: '내 정보' }).click();
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  await expect(page.getByLabel('아바타')).toHaveValue('2');
});

test('면접 기록 조회 기간을 바꾸고 키보드와 바깥 클릭으로 목록을 닫는다', async ({
  page,
}) => {
  await issueVisitorPass(page);
  const startsAt = new Date(Date.now() - 40 * 86400000).toISOString();
  await page.route('**/api/v1/reservations?status=ATTENDED', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 11,
            role: 'INTERVIEWEE',
            status: 'ATTENDED',
            room: { title: '면접 기록', startsAt, status: 'FINISHED' },
          },
        ],
      },
    }),
  );
  await page.goto('/my-page/records');
  const trigger = page.getByRole('button', { name: /조회 기간/ });
  const list = page.getByRole('listbox', { name: '조회 기간' });
  await expect(trigger).toHaveText('최근 3개월');
  await trigger.click();
  await expect(list.getByRole('option')).toHaveText([
    '최근 1개월',
    '최근 3개월',
    '최근 6개월',
    '전체 기간',
  ]);
  await expect(list.getByRole('option', { selected: true })).toHaveText(
    '최근 3개월',
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveText('최근 1개월');
  await expect(list).toBeHidden();
  await expect(
    page.getByText('선택한 기간에 면접 기록이 없어요.'),
  ).toBeVisible();
  await trigger.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText('최근 1개월');
  await trigger.click();
  await page.getByRole('heading', { name: '면접 기록' }).click();
  await expect(list).toBeHidden();
  await trigger.click();
  await list.getByRole('option', { name: '전체 기간' }).click();
  await expect(trigger).toHaveText('전체 기간');
  await expect(page.getByText('면접자로 참여')).toBeVisible();
});

test('정규방과 자유방에 면접관으로만 참여하면 면접 기록은 비어 있다', async ({
  page,
}) => {
  await issueVisitorPass(page);
  await page.clock.install({ time: new Date('2026-12-04T09:00:00+09:00') });
  const attendance = {
    role: 'INTERVIEWER',
    status: 'ATTENDED',
  };
  const regular = {
    title: '정규방 면접',
    scheduleType: 'REGULAR',
    status: 'FINISHED',
    startsAt: '2026-12-03T10:00:00+09:00',
    endsAt: '2026-12-03T10:50:00+09:00',
  };
  await page.route('**/api/v1/reservations?status=ATTENDED', (route) =>
    route.fulfill({
      json: {
        items: [
          { ...attendance, id: 11, room: { ...regular, id: 31 } },
          {
            ...attendance,
            id: 12,
            room: {
              id: 32,
              title: '자유방 면접',
              scheduleType: 'ON_DEMAND',
              status: 'FINISHED',
              startsAt: null,
              endsAt: '2026-12-03T12:30:00+09:00',
            },
          },
          {
            ...attendance,
            id: 13,
            room: {
              ...regular,
              id: 33,
              startsAt: '2026-12-03T15:00:00+09:00',
              endsAt: '2026-12-03T15:50:00+09:00',
            },
          },
          {
            ...attendance,
            id: 14,
            status: 'NO_SHOW',
            room: { ...regular, id: 34 },
          },
          {
            ...attendance,
            id: 15,
            room: { ...regular, id: 35, status: 'IN_PROGRESS' },
          },
        ],
      },
    }),
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type()))
      errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto('/my-page/records');
  await expect(page.getByText('아직 면접 기록이 없어요.')).toBeVisible();
  await expect(page.getByText(/정규방 면접|자유방 면접/)).toHaveCount(0);
  await expect(page.getByText('면접관으로 참여')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /조회 기간/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('locks changes at one hour and keeps the current interview on the calendar', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-11-27T16:59:00+09:00') });
  await issueVisitorPass(page);
  const reservation = {
    id: 11,
    role: 'INTERVIEWEE',
    status: 'RESERVED',
    cancelableUntil: '2026-11-27T17:00:00+09:00',
    waitingRoomOpensAt: '2026-11-27T18:00:00+09:00',
    room: {
      id: 501,
      title: '모의 면접',
      status: 'OPEN',
      startsAt: '2026-11-27T18:00:00+09:00',
      endsAt: '2026-11-27T18:50:00+09:00',
    },
  };
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({ json: { items: [reservation] } }),
  );
  await page.goto('/my-page/schedule');
  const calendar = page.getByRole('complementary', { name: '예약 달력' });
  await calendar.getByRole('button', { name: /11월 27일.*예약/ }).click();
  await expect(calendar.getByText('18:00 · 예약')).toBeVisible();
  await calendar.getByRole('button', { name: /11월 26일/ }).click();
  await expect(calendar.getByText('표시할 면접 일정이 없어요.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /다음 예약/ })).toBeVisible();
  await page.getByRole('button', { name: '예약 취소' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: '역할 변경' })).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: '예약 취소하기' }),
  ).toBeEnabled();
  await page.clock.fastForward(60000);
  await expect(dialog.getByRole('link', { name: '역할 변경' })).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: '예약 취소하기', exact: true }),
  ).toBeDisabled();
  await dialog.getByRole('button', { name: '닫기' }).click();
  await page.clock.fastForward(65 * 60000);
  await calendar.getByRole('button', { name: /11월 27일.*대기 중/ }).click();
  await expect(page.getByRole('link', { name: '대기실 입장' })).toHaveAttribute(
    'href',
    '/interviews/501/waiting-room',
  );
  reservation.status = 'ATTENDED';
  reservation.room.status = 'IN_PROGRESS';
  await page.clock.fastForward(20 * 60000);
  await page.route('**/api/v1/auth/ws-ticket', (route) =>
    route.fulfill({ json: { ticket: 'ticket', expiresIn: 30 } }),
  );
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    ws.onMessage((raw) => {
      expect(JSON.parse(String(raw))).toMatchObject({
        type: 'room.join',
        payload: { interviewId: '501' },
      });
      ws.send(
        JSON.stringify({
          type: 'room.joined',
          payload: { participantId: 'me' },
        }),
      );
    });
  });
  await page.reload();
  await expect(page).toHaveURL('/interviews/501/waiting-room');
  await expect(page.getByRole('status')).toHaveText('대기실에 입장했어요.');
  reservation.status = 'RESERVED';
  reservation.room.status = 'FINISHED';
  await page.clock.fastForward(25 * 60000);
  await page.goto('/my-page/schedule');
  await calendar.getByRole('button', { name: /11월 27일.*종료/ }).click();
  await expect(calendar.getByText('18:00 · 종료')).toBeVisible();
  reservation.status = 'ATTENDED';
  await page.reload();
  await calendar.getByRole('button', { name: /11월 27일.*진행 완료/ }).click();
  await expect(calendar.getByText('18:00 · 진행 완료')).toBeVisible();
});

test('logout keeps the account and withdrawal allows a fresh signup', async ({
  page,
}) => {
  const email = 'member@example.test';
  await issueVisitorPass(page, email);
  await page.goto('/my-page/schedule');
  await expect(page.getByRole('button', { name: '회원탈퇴' })).toHaveCount(0);
  async function confirm(label: string, action = label) {
    await page.getByRole('button', { name: label }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: action })
      .click();
    await expect(page).toHaveURL('/login');
  }
  await confirm('로그아웃');
  await page.getByRole('textbox', { name: '이메일' }).fill(email);
  await page.getByPlaceholder('비밀번호를 입력해 주세요').fill('Example123');
  await page.getByPlaceholder('비밀번호를 입력해 주세요').press('Enter');
  await expect(page).toHaveURL('/my-page/schedule');
  await page.getByRole('link', { name: '내 정보' }).click();
  const otherTab = await page.context().newPage();
  await otherTab.goto('/my-page');
  await expect(
    otherTab.getByRole('button', { name: '내 정보 수정' }),
  ).toBeVisible();
  await confirm('회원탈퇴', '탈퇴하기');
  await expect(otherTab).toHaveURL('/login');
  await page.goto('/signup');
  await submitSignup(page, email);
  await page.goto('/my-page');
  await expect(page).toHaveURL('/signup/avatar');
});
