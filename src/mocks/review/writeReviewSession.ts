import type { FeedbackDraft } from '@/types/review';

type WriteReviewSession = {
  deadline: number;
  feedback: Record<string, FeedbackDraft>;
};

const storageKey = 'moing:example-interview:v1';

function persistSession(state: WriteReviewSession) {
  sessionStorage.setItem(storageKey, JSON.stringify({ state, version: 0 }));
}

export function saveWriteReviewDrafts(
  deadline: number,
  drafts: Record<string, FeedbackDraft>,
) {
  if (Date.now() >= deadline) {
    throw new Error('피드백 작성 시간이 종료됐어요.');
  }
  persistSession({ deadline, feedback: drafts });
}
