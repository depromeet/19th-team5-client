import { createStore } from 'zustand/vanilla';
import type { FeedbackDraft } from '@/types/review';

type FeedbackState = {
  drafts: Record<string, FeedbackDraft>;
  /** 제출을 한 번 눌렀는지. 그 뒤부터 빠진 항목을 표시한다. */
  attempted: boolean;
  seconds: number;
  editDraft: (id: string, draft: FeedbackDraft) => void;
  /** 아직 초안이 없는 면접자만 채운다. 이미 쓰던 초안은 그대로 둔다. */
  addMissingDrafts: (drafts: Record<string, FeedbackDraft>) => void;
  markAttempted: () => void;
  setSeconds: (seconds: number) => void;
};

export function createFeedbackStore(
  drafts: Record<string, FeedbackDraft>,
  seconds: number,
) {
  return createStore<FeedbackState>()((set) => ({
    drafts,
    attempted: false,
    seconds,
    editDraft: (id, draft) =>
      set(({ drafts }) => ({ drafts: { ...drafts, [id]: draft } })),
    addMissingDrafts: (missing) =>
      set(({ drafts }) => ({ drafts: { ...missing, ...drafts } })),
    markAttempted: () => set({ attempted: true }),
    setSeconds: (seconds) =>
      set((state) => (state.seconds === seconds ? state : { seconds })),
  }));
}
export type FeedbackStore = ReturnType<typeof createFeedbackStore>;
