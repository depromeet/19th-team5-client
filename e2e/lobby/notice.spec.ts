import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import {
  bookReservedRoom,
  moveToReservedRoomTime,
} from '../support/reservation.ts';
import { waitingRoomUrl } from '../support/waitingRoom.ts';

test('면접자는 1시간 전 알림과 접힌 시계에서 같은 예약을 확인한다', async ({
  page,
}) => {
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, -59 * 60_000, { pause: true });
  await page.goto('/lobby');
  const notice = page.getByRole('complementary', {
    name: /면접까지 딱 1시간!/,
  });
  await expect(notice).toContainText('17:45 대기실이 열려요');
  await expect(notice.locator('time')).toHaveText('17:00');
  const clock = page.getByRole('button', { name: /예약된 면접 펼치기/ });
  await expect(clock).toContainText('59:00');
  await clock.click();
  const card = page.getByRole('complementary', {
    name: /18:00 · 인성면접 A룸/,
  });
  await expect(card).toContainText('면접자로 참여합니다');
  await expect(card.locator('time')).toHaveText('59:00');
  await card.getByRole('button', { name: '예약 상세보기' }).click();
  await expect(page).toHaveURL(/\/reservations\/rooms\/room-/);
});

test('면접관은 1시간 전 알림에서 2부 질문지를 연다', async ({ page }) => {
  await bookReservedRoom(page, 'interviewer');
  await moveToReservedRoomTime(page, -30 * 60_000);
  await page.goto('/lobby');

  await expect(
    page.getByRole('complementary', { name: /18:00 · 인성면접 A룸/ }),
  ).toContainText('면접관으로 참여');
  await expect(
    page.getByRole('button', { name: 'Space 예약 키오스크 사용하기' }),
  ).toBeVisible();

  await page
    .getByRole('complementary', { name: '면접자 서류 도착!' })
    .getByRole('button', { name: '질문지 작성' })
    .click();
  await expect(
    page.getByRole('dialog', { name: '면접 준비해볼까요?' }),
  ).toBeVisible();
});

test('대기실이 열리면 알림에서 대기실로 들어간다', async ({ page }) => {
  await installFakeMicrophone(page);
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, -10 * 60_000);
  await page.goto('/lobby');

  await page
    .getByRole('complementary', { name: '인성면접 A룸, 대기실이 열렸어요.' })
    .getByRole('button', { name: '대기실 입장' })
    .click();
  await expect(page).toHaveURL(waitingRoomUrl);
  await expect(
    page.getByRole('dialog', { name: '아-아, 마이크 테스트' }),
  ).toBeVisible();
});

test('알림 닫기를 누르면 알림 카드를 닫는다', async ({ page }) => {
  await bookReservedRoom(page, 'interviewee');
  await moveToReservedRoomTime(page, -10 * 60_000);
  await page.goto('/lobby');

  const notice = page.getByRole('complementary', {
    name: '인성면접 A룸, 대기실이 열렸어요.',
  });
  await notice.getByRole('button', { name: '알림 닫기' }).click();
  await expect(notice).toBeHidden();
});
