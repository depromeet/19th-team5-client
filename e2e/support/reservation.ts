import { expect, type Page } from '@playwright/test';
import {
  chooseAvatar,
  skipLobbyTour,
  skipResume,
  submitSignup,
} from './signup.ts';

export type InterviewRole = 'interviewee' | 'interviewer';

/** 예약 테스트의 기준 시각. 이 시각에 가입하면 다음 날 저녁 방부터 예약할 수 있다. */
export const reservationStart = new Date('2026-11-26T12:00:00+09:00');

const reservedRoomStartsAt = new Date('2026-11-27T18:00:00+09:00').getTime();

/** 기준 시각에 가입하면 가장 먼저 예약할 수 있는 방(18:00 인성면접 A룸) */
export const reservedRoom = {
  id: `room-${reservedRoomStartsAt}`,
  startsAt: reservedRoomStartsAt,
};

/** 회원가입을 마쳐 방문 출입증을 받는다. 출입증이 있어야 면접을 예약할 수 있다. */
export async function issueVisitorPass(page: Page, email?: string) {
  await page.goto('/signup');
  await submitSignup(page, email);
  await chooseAvatar(page);
  await skipResume(page);
}

/** 기준 시각에 가입하고, 인성면접 A룸을 주어진 역할로 예약한다. */
export async function bookReservedRoom(
  page: Page,
  role: InterviewRole,
  {
    email,
    startsAt = reservedRoom.startsAt,
  }: { email?: string; startsAt?: number } = {},
) {
  await page.clock.install({ time: reservationStart });
  await issueVisitorPass(page, email);
  await page.goto(`/reservations/rooms/room-${startsAt}`);
  if (role === 'interviewer') {
    await page.getByRole('button', { name: '면접관', exact: true }).click();
    await page.getByRole('button', { name: '면접관 자리 예약하기' }).click();
    await page.getByRole('button', { name: '면접관으로 예약하기' }).click();
  } else {
    await page.getByRole('button', { name: '면접권 1장으로 예약하기' }).click();
    await page.getByRole('button', { name: '면접자로 예약하기' }).click();
  }
  // 예약하면 로비로 돌아와 출입증을 띄운다. 닫아야 로비를 다시 열어도 출입증이 뜨지 않는다.
  const receipt = page.getByRole('dialog', { name: '면접 예약이 완료됐어요' });
  await receipt.getByRole('button', { name: '로비로 가기' }).click();
  await expect(receipt).toBeHidden();
  await skipLobbyTour(page);
}

/**
 * 시계를 예약한 면접의 시작 시각 기준으로 옮긴다. offset이 음수면 시작 전이다.
 * pause가 true면 그 시각에 시계를 멈춰 둔다.
 */
export async function moveToReservedRoomTime(
  page: Page,
  offset: number,
  { pause = false } = {},
) {
  await page.clock.pauseAt(reservedRoom.startsAt + offset);
  if (!pause) await page.clock.resume();
}
