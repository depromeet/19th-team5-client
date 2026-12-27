import { apiClient } from './client';

export type CandidateDocument = {
  intervieweeId: number;
  nickname: string;
  avatarId: 1 | 2 | null;
  careerLevel: string;
  activityLevel?: { name: string };
  coverLetters: { content: string }[];
  experiences: {
    title: string;
    role: string;
    startMonth: string;
    endMonth: string | null;
    description: string;
  }[];
  portfolios: {
    fileName: string;
    sizeBytes: number;
    url: string;
    expiresAt: string;
  }[];
};
export type PreparationQuestion = {
  question: string;
  intent: string;
  answerGuide?: string | null;
};
const candidatesPath = (roomId: number) =>
  `/api/v1/interview-rooms/${roomId}/interviewees`;
export async function getCandidates(roomId: number, signal: AbortSignal) {
  return (
    await apiClient.get<{ items: CandidateDocument[] }>(
      candidatesPath(roomId),
      { signal },
    )
  ).data.items;
}
const questionsPath = (roomId: number, id: number) =>
  `${candidatesPath(roomId)}/${id}/questions`;
export async function getQuestions(
  roomId: number,
  id: number,
  signal?: AbortSignal,
) {
  return (
    await apiClient.get<{ items: PreparationQuestion[] }>(
      questionsPath(roomId, id),
      { signal },
    )
  ).data.items;
}
export async function putQuestions(
  roomId: number,
  id: number,
  items: PreparationQuestion[],
) {
  return (
    await apiClient.put<{ items: PreparationQuestion[] }>(
      questionsPath(roomId, id),
      { items },
    )
  ).data.items;
}
