import { apiClient } from './client';
import type { PreparationQuestion } from './preparationApi';

type QuestionArchiveGroup = {
  roomId: number;
  startsAt: string | null;
  intervieweeLabel?: string;
  questions: PreparationQuestion[];
};

export async function getQuestionArchive(months: number, signal: AbortSignal) {
  const { data } = await apiClient.get<{ groups: QuestionArchiveGroup[] }>(
    '/api/v1/members/me/questions',
    { params: { months }, signal },
  );
  return data.groups;
}
