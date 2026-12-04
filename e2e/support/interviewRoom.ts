import type { Page } from '@playwright/test';
import {
  bookReservedRoom,
  type InterviewRole,
  moveToReservedRoomTime,
  reservedRoom,
} from './reservation.ts';

/** 예약한 방의 면접방 주소. 역할은 주소가 아니라 예약에서 정해진다. */
export const interviewRoomUrl = new RegExp(
  `/interviews/${reservedRoom.id}/interview-room(\\?.*)?$`,
);

/**
 * 인성면접 A룸을 예약하고, 시작 시각에 면접방으로 들어간다.
 * pause가 true면 시각을 멈춘 채 들어가, 시간은 fastForward로만 흐른다.
 */
export async function enterInterviewRoom(
  page: Page,
  role: InterviewRole,
  { pause = false } = {},
) {
  await bookReservedRoom(page, role);
  await moveToReservedRoomTime(page, 0, { pause });
  await page.goto(`/interviews/${reservedRoom.id}/interview-room`);
}

/**
 * 면접방 진행 시간(ms). 목 시간표(src/mocks/interview-room/schedule.ts)와 같은 값이라,
 * 시간표를 바꾸면 함께 바꾼다.
 */
export const roomTiming = {
  /** 부가 시작된 뒤 면접자 화면에 질문이 뜨기까지 */
  questionDelay: 5_000,
  /** 각 부의 진행 시간 */
  part: 10 * 60_000,
};
