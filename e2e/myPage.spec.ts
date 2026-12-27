import { expect, type Page, test } from '@playwright/test';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import {
  bookReservedRoom,
  issueVisitorPass,
  moveToReservedRoomTime,
  reservedRoom,
} from './support/reservation.ts';
import {
  chooseAvatar,
  skipLobbyTour,
  skipResume,
  submitSignup,
} from './support/signup.ts';
import { finishMicTest } from './support/waitingRoom.ts';

test('opens My Page from the lobby and persists avatar changes', async ({
  page,
}) => {
  await page.goto('/signup');
  await submitSignup(page);
  await chooseAvatar(page);
  await skipResume(page);
  await page.goto('/lobby');
  await skipLobbyTour(page);
  await page.getByRole('link', { name: '마이페이지' }).click();
  await expect(
    page.getByRole('heading', { name: '내 정보', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  await page.getByLabel('아바타').selectOption('girl');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '저장하기' })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('link', { name: '면접 스케줄' }).click();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: '면접 스케줄' }),
  ).toBeVisible();
  await page.getByRole('link', { name: '내 정보' }).click();
  await page.getByRole('button', { name: '내 정보 수정' }).click();
  await expect(page.getByLabel('아바타')).toHaveValue('girl');
});

test('cancels a reservation and returns its interview ticket', async ({
  page,
}) => {
  await bookReservedRoom(page, 'interviewee');
  await page.goto('/my-page/schedule');
  const calendar = page.getByRole('complementary', { name: '예약 달력' });
  await calendar.getByRole('button', { name: /11월 27일.*예약/ }).click();
  await expect(calendar.getByText('18:00 · 예약')).toBeVisible();
  await calendar.getByRole('button', { name: /11월 26일/ }).click();
  await expect(calendar.getByText('표시할 면접 일정이 없어요.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /다음 예약/ })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('1장');
  await page.getByRole('button', { name: '예약 취소' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '예약 취소하기' }).click();
  await expect(page.getByRole('status')).toHaveText(
    '예약을 취소하고 면접권을 돌려드렸어요.',
  );
  await expect(page.getByRole('button', { name: '예약 취소' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('banner')).toContainText('2장');
  await page.goto('/reservations/mine');
  await expect(page.getByText('예약한 면접방이 없어요.')).toBeVisible();
});

test('면접 기록 조회 기간을 바꾸고 키보드와 바깥 클릭으로 목록을 닫는다', async ({
  page,
}) => {
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, 40 * 24 * 60 * 60_000);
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

test('removes the recording from an interview record after confirmation', async ({
  page,
}) => {
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, 35 * 60_000);
  await page.goto(`/my-page/records/${reservedRoom.id}`);
  await expect(page.getByText('피드백을 기다리는 중이에요.')).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByText('내가 받은 질문')).toHaveCount(0);
  await expect(page.locator('audio')).toHaveCount(0);
  await moveToReservedRoomTime(page, 75 * 60_000);
  await expect(
    page.getByRole('heading', { name: '받은 피드백' }),
  ).toBeVisible();
  await expect(page.getByText('근거가 부족해요')).toBeVisible();
  await expect(page.getByText(/명이 체크했어요/)).toHaveCount(0);
  const first = page.getByRole('tab', { name: '면접관 A' });
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await expect(
    page.getByText('도움을 요청하고 감사할 줄 아는 협업 태도를 봐요.'),
  ).toBeVisible();
  await first.press('ArrowRight');
  await expect(page.getByText('근거가 부족해요')).toHaveCount(0);
  await expect(page.getByText('명확한 전달')).toBeVisible();
  await expect(page.getByRole('tab', { name: '면접관 B' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByText('가설을 데이터로 검증하는 과정을 봐요.'),
  ).toBeVisible();
  await first.click();
  await page.getByText(/Q2. 팀원과 의견/).click();
  await expect(
    page.getByText('다른 의견을 듣고 합의하는 과정을 봐요.'),
  ).toBeVisible();
  const audio = page.locator('audio');
  await expect
    .poll(() =>
      audio.evaluate((element) => (element as HTMLAudioElement).duration),
    )
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: '녹음 삭제' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '취소' }).click();
  const play = page.getByRole('button', { name: '답변 재생' });
  await expect(play).toBeVisible();
  await play.click();
  await page.getByRole('button', { name: '일시 정지' }).click();
  await expect(play).toBeVisible();
  await expect(
    page.getByRole('slider', { name: '답변 재생 위치' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '녹음 삭제' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '삭제', exact: true })
    .click();
  await page.reload();
  await expect(page.getByText('저장된 녹음이 없어요.')).toBeVisible();
});

test('keeps archived questions private between interviewers in the same room', async ({
  page,
  context,
}) => {
  await installFakeMicrophone(page);
  await bookReservedRoom(page, 'interviewer');
  const other = await context.newPage();
  await bookReservedRoom(other, 'interviewer', {
    email: 'another@example.com',
  });
  await moveToReservedRoomTime(page, -10 * 60_000);
  await page.goto('/my-page/questions');
  await page.getByRole('link', { name: '대기실 입장' }).click();
  await finishMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  await page
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  await page
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('팀원과 어떻게 협업했나요?');
  await page
    .getByRole('textbox', { name: '질문 의도' })
    .fill('협업 과정을 확인해요.');
  await page.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await page
    .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
    .getByRole('button', { name: '대기실로 돌아가기' })
    .click();
  await expect(
    page.getByRole('dialog', { name: '면접 준비해볼까요?' }),
  ).toBeHidden();
  await moveToReservedRoomTime(page, 35 * 60_000);
  await page.goto('/my-page/questions');
  await page
    .locator('summary')
    .filter({ hasText: /Q1\s*팀원과 어떻게 협업했나요\?/ })
    .click();
  await expect(page.getByText('협업 과정을 확인해요.')).toBeVisible();
  await other.goto('/my-page/questions');
  await expect(other.getByText('보관된 질문이 없어요.')).toBeVisible();
});

async function duplicateTab(page: Page) {
  const opened = page.waitForEvent('popup');
  await page.evaluate(() => window.open(location.href) && true);
  return opened;
}

test('preserves the saved resume when a second tab submits an older copy', async ({
  page,
}) => {
  await issueVisitorPass(page);
  await page.goto('/my-page');
  const other = await duplicateTab(page);
  const save = (tab: Page) =>
    tab.getByRole('button', { name: '변경사항 저장하기', exact: true });
  await expect(save(other)).toBeVisible();
  await page.locator('input[type=file]').setInputFiles({
    name: 'portfolio.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 test'),
  });
  await expect(page.getByText('portfolio.pdf', { exact: true })).toBeVisible();
  await save(page).click();
  await expect(page.getByRole('status')).toHaveText('저장했어요.');
  await save(other).click();
  await expect(other.getByRole('alert')).toContainText('다른 탭');
  await other.reload();
  await expect(other.getByText('portfolio.pdf', { exact: true })).toBeVisible();
});

test('can attach a new PDF after cancelling a pending upload', async ({
  page,
}) => {
  await issueVisitorPass(page);
  await page.goto('/my-page');
  await page.evaluate(() => {
    const original = FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer = () => {
      FileReader.prototype.readAsArrayBuffer = original;
    };
  });
  const input = page.locator('input[type=file]');
  const file = {
    name: 'portfolio.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 test'),
  };
  await input.setInputFiles(file);
  await expect(page.getByRole('button', { name: '첨부 취소' })).toBeVisible();
  await page.getByRole('button', { name: '변경 취소', exact: true }).click();
  await expect(page.getByRole('button', { name: '첨부 취소' })).toHaveCount(0);
  await input.setInputFiles(file);
  await expect(page.getByText('portfolio.pdf', { exact: true })).toBeVisible();
});

test('hands the question editor to the next tab with the latest draft', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await bookReservedRoom(page, 'interviewer');
  await moveToReservedRoomTime(page, -10 * 60_000);
  await page.goto(`/interviews/${reservedRoom.id}/waiting-room`);
  await finishMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const add = page.getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' });
  await add.click();
  const other = await duplicateTab(page);
  await other.clock.install({
    time: new Date(reservedRoom.startsAt - 10 * 60_000),
  });
  await installFakeMicrophone(other);
  await other.goto(`/interviews/${reservedRoom.id}/waiting-room`);
  await finishMicTest(other);
  await other.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  await expect(other.getByRole('status')).toContainText('다른 탭');
  await page
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('프로젝트에서 어떤 역할을 했나요?');
  await page
    .getByRole('textbox', { name: '질문 의도' })
    .fill('기여도를 확인해요.');
  await page.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await page
    .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
    .getByRole('button', { name: '대기실로 돌아가기' })
    .click();
  await expect(
    other.getByRole('button', { name: '프로젝트에서 어떤 역할을 했나요?' }),
  ).toBeVisible();
});

test('locks changes at one hour and keeps the current interview on the calendar', async ({
  page,
}) => {
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, -61 * 60_000);
  await page.goto('/my-page/schedule');
  await page.getByRole('button', { name: '예약 취소' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: '역할 변경' })).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: '예약 취소하기' }),
  ).toBeEnabled();
  await moveToReservedRoomTime(page, -60 * 60_000);
  await expect(dialog.getByRole('link', { name: '역할 변경' })).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: '예약 취소하기', exact: true }),
  ).toBeDisabled();
  await dialog.getByRole('button', { name: '닫기' }).click();
  await moveToReservedRoomTime(page, 5 * 60_000);
  await page.getByRole('button', { name: /11월 27일.*진행 중/ }).click();
  await expect(page.getByRole('link', { name: '면접방 입장' })).toBeVisible();
  await moveToReservedRoomTime(page, 30 * 60_000);
  await expect(page.getByText('18:00 · 진행 완료')).toBeVisible();
});

test('refunds an interview without interviewers only once', async ({
  page,
}) => {
  const startsAt = new Date('2026-11-28T23:00:00+09:00').getTime();
  await bookReservedRoom(page, 'interviewee', { startsAt });
  await page.goto('/my-page/schedule');
  await expect(page.getByRole('banner')).toContainText('1장');
  await page.clock.pauseAt(startsAt);
  await page.clock.resume();
  await expect(page.getByText(/면접관이 모이지 않아/)).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('2장');
  await page.reload();
  await expect(page.getByRole('banner')).toContainText('2장');
  await page.goto('/my-page/records');
  await expect(page.getByText('아직 면접 기록이 없어요.')).toBeVisible();
});

test('allows cancellation but hides role changes when the opposite role is full', async ({
  page,
}) => {
  const startsAt = new Date('2026-11-28T19:00:00+09:00').getTime();
  await bookReservedRoom(page, 'interviewer', { startsAt });
  await page.goto('/my-page/schedule');
  await page.getByRole('button', { name: '예약 취소' }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('button', { name: '예약 취소하기', exact: true }),
  ).toBeVisible();
  await expect(dialog.getByRole('link', { name: '역할 변경' })).toHaveCount(0);
});

test('local logout keeps the account and withdrawal allows a fresh signup', async ({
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
  await otherTab.getByRole('textbox', { name: '이메일' }).fill(email);
  await otherTab
    .getByPlaceholder('비밀번호를 입력해 주세요')
    .fill('Example123');
  await otherTab.getByPlaceholder('비밀번호를 입력해 주세요').press('Enter');
  await expect(
    otherTab.getByRole('button', { name: '내 정보 수정' }),
  ).toBeVisible();
  await page.evaluate((address) => {
    localStorage.setItem(`moing:question-sheets:${address}`, '{}');
    localStorage.setItem('moing:question-sheets:other@example.test', '{}');
  }, email);
  await confirm('회원탈퇴', '탈퇴하기');
  await expect(otherTab).toHaveURL('/login');
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) =>
        key.startsWith('moing:question-sheets:'),
      ),
    ),
  ).toEqual(['moing:question-sheets:other@example.test']);
  await page.goto('/signup');
  await submitSignup(page, email);
  await page.goto('/my-page');
  await expect(page).toHaveURL('/signup/avatar');
});
