import { apiClient } from './client';

export const localReview =
  import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL;

type Result = {
  room: { title: string; startsAt: string };
  keywords: {
    label: string;
    count: number;
    type: 'GOOD' | 'IMPROVEMENT';
    interviewerLabel?: string;
  }[];
  comments: { interviewerLabel: string; text: string }[];
  questions: { question: string; intent: string; answerGuide: string | null }[];
  activityLevel?: { name: string } | null;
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
    await apiClient.get<Result>(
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
