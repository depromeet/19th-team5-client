import { feedbackKeywords } from '@/constants/review/feedbackKeywords';
import { writeReviewData } from '@/mocks/review/writeReviewData';
import type { FeedbackApi, InterviewFeedback } from '@/types/review';
import {
  clearFeedbackDrafts,
  getFeedbackDraftKey,
} from '@/utils/feedbackDraftStorage';

type WriteReviewSession = { deadline: number; submitted?: string[] };

const storageKey = 'moing:example-interview:v1';
const draftKey = getFeedbackDraftKey('local', 'example-interview');
let fallback: WriteReviewSession | undefined;

function restoreSession(): WriteReviewSession | undefined {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw === null) return;
    // 기존 모의 세션에서 쓰던 저장 형식을 읽는다.
    const { state }: { state?: WriteReviewSession } = JSON.parse(raw);
    if (state && Number.isFinite(state.deadline)) return state;
  } catch {
    // 저장소를 읽을 수 없어도 작성 화면을 열 수 있다.
  }
}

function persistSession(state: WriteReviewSession) {
  fallback = state;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ state, version: 0 }));
  } catch {
    // 저장소가 차단된 경우에도 현재 탭에서는 기존 마감 시각을 유지한다.
  }
}

function currentSession() {
  const session = restoreSession() ?? fallback;
  if (session) return session;
  const created: WriteReviewSession = {
    deadline: Date.now() + writeReviewData.durationMinutes * 60_000,
  };
  persistSession(created);
  return created;
}

/** 로컬 모의 모드의 평가표. 마감은 처음 연 때부터 정해진 분 뒤다. */
export function loadWriteReview(): InterviewFeedback {
  const { deadline, submitted = [] } = currentSession();
  const { durationMinutes: _, ticketBalance: __, ...data } = writeReviewData;
  return {
    ...data,
    draftKey,
    deadline,
    keywords: feedbackKeywords,
    interviewees: data.interviewees.map((person) => ({
      ...person,
      submitted: submitted.includes(person.id),
    })),
  };
}

/** 서버 대신 이 탭에 제출 기록을 남긴다. 마지막 면접자를 내면 면접권을 준다. */
export const writeReviewApi: FeedbackApi = {
  async submit(id) {
    const session = currentSession();
    if (Date.now() > session.deadline)
      throw Object.assign(new Error('closed'), {
        isAxiosError: true,
        response: { status: 409, data: { code: 'EVALUATION_CLOSED' } },
      });
    const submitted = [...new Set([...(session.submitted ?? []), id])];
    persistSession({ ...session, submitted });
    return {
      ticketGranted: submitted.length === writeReviewData.interviewees.length,
    };
  },
  async refresh() {
    return new Set(currentSession().submitted ?? []);
  },
  async ticketBalance() {
    return writeReviewData.ticketBalance + 1;
  },
};

/**
 * 면접이 끝나 평가 화면으로 넘어갈 때 부른다. 같은 탭에서 면접을 다시 해도
 * 지난 면접의 마감 시각과 작성 내용이 아닌 새 평가표로 시작한다.
 */
export function startWriteReviewSession() {
  fallback = undefined;
  clearFeedbackDrafts(draftKey);
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // 저장소가 차단돼도 평가 화면은 새 마감 시각으로 열린다.
  }
}
