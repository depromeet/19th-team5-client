import { apiClient } from './client';

export const localReview =
  import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL;

export type ResultKeyword = {
  code: string;
  /** 서버 개발 임시값. 화면 문구는 code로 정한다. */
  label: string;
  type: 'GOOD' | 'IMPROVEMENT';
};
/** 결과 봉투에 나온 면접관. 평가표를 낸 면접관만 온다. */
export type ResultInterviewer = {
  /** 면접관의 예약 ID. 좋아요 API에 쓴다 */
  interviewerId: number;
  liked: boolean;
  /** 탈퇴한 면접관이면 null */
  nickname: string | null;
  avatarId: number | null;
  keywords: ResultKeyword[];
  comment: string | null;
};
/** GET /reservations/{reservationId}/result 응답(EVL-03) */
export type InterviewResult = {
  room: {
    title: string;
    scheduleType: 'REGULAR' | 'ON_DEMAND';
    /** 자유방은 null */
    startsAt: string | null;
    /** 자유방에서 운영자가 시작한 시각. 정규방은 null */
    startedAt: string | null;
    endedAt: string;
    durationMinutes: number;
  };
  resultOpenedAt: string;
  interviewers: ResultInterviewer[];
  questions: { questionId: string; text: string; askedAt: string }[];
  intervieweeCount: number;
  interviewerCount: number;
  ticketBalance: number;
};
type EvaluationStatus = {
  /** 시작 전 자유방은 종료 예정 시각이 없어 마감도 null이다 */
  deadline: string | null;
  interviewees: {
    intervieweeId: number;
    nickname: string;
    /** 면접자가 가입 때 고른 아바타 */
    avatarId: 1 | 2;
    submitted: boolean;
  }[];
};

export async function getResult(id: string, signal: AbortSignal) {
  return (
    await apiClient.get<InterviewResult>(
      `/api/v1/reservations/${encodeURIComponent(id)}/result`,
      { signal },
    )
  ).data;
}
export async function getEvaluationStatus(id: string, signal: AbortSignal) {
  return (
    await apiClient.get<EvaluationStatus>(
      `/api/v1/interview-rooms/${encodeURIComponent(id)}/evaluations`,
      { signal },
    )
  ).data;
}

export async function submitEvaluation(
  roomId: string,
  input: {
    intervieweeId: number;
    goodKeywords: string[];
    improvementKeywords: string[];
    comment: string | null;
  },
) {
  return (
    await apiClient.post<{
      submittedCount: number;
      totalCount: number;
      ticketGranted: number;
    }>(
      `/api/v1/interview-rooms/${encodeURIComponent(roomId)}/evaluations`,
      input,
    )
  ).data;
}

/** 결과 봉투의 면접관에게 좋아요를 보내거나 거둔다. 같은 요청을 다시 보내도 결과는 같다. */
export async function setInterviewerLike(
  reservationId: string,
  interviewerId: number,
  liked: boolean,
) {
  const url = `/api/v1/reservations/${encodeURIComponent(reservationId)}/likes/${interviewerId}`;
  await (liked ? apiClient.put(url) : apiClient.delete(url));
}
