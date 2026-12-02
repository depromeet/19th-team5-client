import type { InterviewPart } from '@/types/interview-room/interviewRoom';

/** 면접방 진행 시간(초). API가 생기면 면접 설정 응답으로 바꾼다. */
export const mockSchedule = {
  /** 면접장에 들어온 뒤 자리에 앉지 않으면 자동으로 앉히기까지 */
  seatingSeconds: 60,
  /** 각 부의 진행 시간. 시안 값(10분)이며, 세 부를 더하면 예약한 면접 시간(30분)과 같다. */
  partSeconds: { common: 10 * 60, custom: 10 * 60, free: 10 * 60 },
  /** 부가 시작된 뒤 면접자 화면에 질문이 뜨기까지. 면접관이 질문을 고르는 시간을 흉내 낸다. */
  questionDelaySeconds: 5,
  /** 면접이 끝난 뒤 면접관이 평가표를 낼 수 있는 시간 */
  evaluationSeconds: 5 * 60,
} as const satisfies {
  seatingSeconds: number;
  partSeconds: Record<InterviewPart, number>;
  questionDelaySeconds: number;
  evaluationSeconds: number;
};

export const task3PartSeconds = {
  common: 60,
  custom: 60,
  free: 60,
} as const satisfies Record<InterviewPart, number>;

export const task4PartSeconds = {
  common: 40,
  custom: 40,
  free: 40,
} as const satisfies Record<InterviewPart, number>;
