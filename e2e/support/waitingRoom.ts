import { expect, type Page } from '@playwright/test';
import {
  bookReservedRoom,
  type InterviewRole,
  moveToReservedRoomTime,
  reservedRoom,
} from './reservation.ts';

/** 예약한 방의 대기실 주소. 역할은 주소가 아니라 예약에서 정해진다. */
export const waitingRoomUrl = new RegExp(
  `/interviews/${reservedRoom.id}/waiting-room(\\?.*)?$`,
);

/** 인성면접 A룸을 예약하고, 시작 10분 전(대기실은 15분 전에 열린다)에 대기실로 들어간다. */
export async function enterWaitingRoom(page: Page, role: InterviewRole) {
  await bookReservedRoom(page, role);
  await moveToReservedRoomTime(page, -10 * 60_000);
  return page.goto(`/interviews/${reservedRoom.id}/waiting-room`);
}

export const micTestDialog = (page: Page) =>
  page.getByRole('dialog', { name: '아-아, 마이크 테스트' });

export const voiceReviewDialog = (page: Page) =>
  page.getByRole('dialog', { name: '목소리, 잘 들리나요?' });

export async function finishMicTest(page: Page, dismissOnboarding = true) {
  const micTest = micTestDialog(page);
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: '확인' }).click();
  const review = voiceReviewDialog(page);
  await review.getByRole('button', { name: '확인', exact: true }).click();
  await expect(review).toBeHidden();
  const closeOnboarding = page.getByRole('button', {
    name: '대기실 안내 닫기',
  });
  if (dismissOnboarding && (await closeOnboarding.isVisible())) {
    await closeOnboarding.click();
  }
}
