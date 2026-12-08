import { apiClient } from './client';

export const localReview =
  import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL;

type Result = {
  room: { title: string; startsAt: string };
  keywords: { label: string; count: number; type: 'GOOD' | 'IMPROVEMENT' }[];
  comments: { interviewerLabel: string; text: string }[];
  questions: { question: string; intent: string; answerGuide: string }[];
  activityLevel: { current: number; name: string };
  ticketBalance: number;
};
type EvaluationStatus = {
  deadline: string;
  interviewees: {
    intervieweeId: number;
    nickname: string;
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
