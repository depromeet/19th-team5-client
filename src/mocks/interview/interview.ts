/** 면접방 인원(면접자·면접관 각 2명). API가 생기면 같은 모양의 응답으로 교체한다. */
export const interviewMock = {
  headcount: { interviewee: 2, interviewer: 2 },
} as const;

/** 대기실 연결이 끊긴 뒤 다시 들어올 수 있는 시간(초) */
export const mockCountdowns = {
  rejoin: 3 * 60,
} as const;
