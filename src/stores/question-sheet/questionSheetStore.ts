import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { useAuthStore } from '@/stores/authStore';
import type {
  QuestionDraft,
  QuestionPatch,
} from '@/types/question-sheet/questionDraft';
import {
  isFinishedQuestion,
  maxQuestions,
} from '@/utils/question-sheet/questionDraft';

/** 면접 하나에 면접자별 질문 목록을 둔다. */
type QuestionSheets = Record<string, Record<string, QuestionDraft[]>>;

type QuestionSheetState = {
  sheets: QuestionSheets;
  savedSheets: QuestionSheets;
  appendWaitingQuestion: (
    interviewId: string,
    candidateId: string,
    draft: QuestionDraft,
  ) => void;
  addQuestion: (interviewId: string, candidateId: string) => string | null;
  updateQuestion: (
    interviewId: string,
    candidateId: string,
    questionId: string,
    patch: QuestionPatch,
  ) => void;
  removeQuestion: (
    interviewId: string,
    candidateId: string,
    questionId: string,
  ) => void;
  /** 비어 있거나 조건을 못 채운 질문을 지운다. 나가기 전에 부른다. */
  removeUnfinished: (interviewId: string) => void;
};

function updateSheet(
  sheets: QuestionSheets,
  interviewId: string,
  candidateId: string,
  update: (questions: QuestionDraft[]) => QuestionDraft[],
): QuestionSheets {
  const interview = sheets[interviewId] ?? {};
  return {
    ...sheets,
    [interviewId]: {
      ...interview,
      [candidateId]: update(interview[candidateId] ?? []),
    },
  };
}

// Guest drafts stay in their original tab. Only account-owned sheets are shared.
function createQuestionSheetStore(email: string | null) {
  return createStore<QuestionSheetState>()(
    persist(
      (set, get) => ({
        sheets: {},
        savedSheets: {},
        appendWaitingQuestion: (interviewId, candidateId, draft) => {
          if (!isFinishedQuestion(draft)) throw new Error('작성 중인 질문');
          set(({ sheets, savedSheets }) => {
            const current = (sheets[interviewId]?.[candidateId] ?? []).filter(
              ({ text }) => text.trim(),
            );
            if (current.length >= maxQuestions)
              throw new Error('질문 개수 초과');
            const next = [...current, draft];
            return {
              sheets: updateSheet(sheets, interviewId, candidateId, () => next),
              savedSheets: updateSheet(
                savedSheets,
                interviewId,
                candidateId,
                () => next.filter(isFinishedQuestion),
              ),
            };
          });
        },
        addQuestion: (interviewId, candidateId) => {
          const questions = get().sheets[interviewId]?.[candidateId] ?? [];
          if (questions.length >= maxQuestions) return null;
          const id = crypto.randomUUID();
          set(({ sheets }) => ({
            sheets: updateSheet(sheets, interviewId, candidateId, (list) => [
              ...list,
              { id, text: '', intent: '', answerGuide: '' },
            ]),
          }));
          return id;
        },
        updateQuestion: (interviewId, candidateId, questionId, patch) =>
          set(({ sheets }) => ({
            sheets: updateSheet(sheets, interviewId, candidateId, (list) =>
              list.map((question) =>
                question.id === questionId
                  ? { ...question, ...patch }
                  : question,
              ),
            ),
          })),
        removeQuestion: (interviewId, candidateId, questionId) =>
          set(({ sheets }) => ({
            sheets: updateSheet(sheets, interviewId, candidateId, (list) =>
              list.filter((question) => question.id !== questionId),
            ),
          })),
        removeUnfinished: (interviewId) =>
          set(({ sheets, savedSheets }) => {
            const interview = sheets[interviewId] ?? {};
            const finished = Object.fromEntries(
              Object.entries(interview).map(([candidateId, questions]) => [
                candidateId,
                questions.filter(isFinishedQuestion),
              ]),
            );
            return {
              sheets: { ...sheets, [interviewId]: finished },
              savedSheets: { ...savedSheets, [interviewId]: finished },
            };
          }),
      }),
      {
        name:
          email === null
            ? 'moing:question-sheets'
            : `moing:question-sheets:${email}`,
        storage: createJSONStorage(() =>
          email === null ? sessionStorage : localStorage,
        ),
        partialize: ({ sheets, savedSheets }) => ({ sheets, savedSheets }),
      },
    ),
  );
}

const stores = new Map<
  string | null,
  ReturnType<typeof createQuestionSheetStore>
>();

function getStore(email: string | null) {
  const existing = stores.get(email);
  if (existing) return existing;
  const store = createQuestionSheetStore(email);
  stores.set(email, store);
  return store;
}

export function useQuestionSheetStore<T>(
  select: (state: QuestionSheetState) => T,
) {
  const email = useAuthStore((state) => state.email);
  return useStore(getStore(email), select);
}

export function getQuestionSheetState() {
  return getStore(useAuthStore.getState().email).getState();
}

export function refreshQuestionSheets(email: string) {
  return getStore(email).persist.rehydrate();
}

function syncQuestionSheets(event: StorageEvent) {
  const email = useAuthStore.getState().email;
  if (email && event.key === `moing:question-sheets:${email}`)
    void refreshQuestionSheets(email);
}

window.addEventListener('storage', syncQuestionSheets);
import.meta.hot?.dispose(() =>
  window.removeEventListener('storage', syncQuestionSheets),
);
