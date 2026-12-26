import type { FeedbackDraft } from '@/types/review';

const prefix = 'moing:feedback-drafts:v1:';

type StoredDrafts = { deadline: number; drafts: Record<string, FeedbackDraft> };

/** 계정과 면접방마다 따로 저장한다. 같은 브라우저의 다른 계정과 섞이지 않는다. */
export function getFeedbackDraftKey(email: string, roomId: string) {
  return `${prefix}${JSON.stringify([email, roomId])}`;
}

function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

function toDraft(value: unknown): FeedbackDraft | undefined {
  if (!value || typeof value !== 'object') return;
  const { strengths, improvements, comment } = value as Record<string, unknown>;
  if (
    isStringList(strengths) &&
    isStringList(improvements) &&
    typeof comment === 'string'
  )
    return { strengths, improvements, comment };
}

function read(key: string): StoredDrafts | undefined {
  const raw = localStorage.getItem(key);
  if (raw === null) return;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') return;
  const { deadline, drafts } = parsed as Record<string, unknown>;
  if (typeof deadline !== 'number' || !drafts || typeof drafts !== 'object')
    return;
  return {
    deadline,
    drafts: Object.fromEntries(
      Object.entries(drafts).flatMap(([id, draft]) => {
        const valid = toDraft(draft);
        return valid ? [[id, valid]] : [];
      }),
    ),
  };
}

/** 마감이 지난 평가표 초안은 다시 제출할 수 없으니 지운다. */
function pruneExpired(now: number) {
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index);
    if (!key?.startsWith(prefix)) continue;
    try {
      const stored = read(key);
      if (!stored || stored.deadline <= now) localStorage.removeItem(key);
    } catch {
      localStorage.removeItem(key);
    }
  }
}

/** 이 브라우저에 저장한 작성 중인 평가표. 없거나 읽을 수 없으면 빈 객체 */
export function loadFeedbackDrafts(key: string): Record<string, FeedbackDraft> {
  try {
    pruneExpired(Date.now());
    return read(key)?.drafts ?? {};
  } catch {
    // 저장소가 막혀 있어도 빈 평가표로 작성할 수 있다.
    return {};
  }
}

/** 작성 중인 평가표를 저장한다. 저장소가 막혀 있으면 예외를 던진다. */
export function saveFeedbackDrafts(
  key: string,
  deadline: number,
  drafts: Record<string, FeedbackDraft>,
) {
  if (Object.keys(drafts).length === 0) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(key, JSON.stringify({ deadline, drafts }));
}

export function clearFeedbackDrafts(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // 지우지 못한 초안은 마감이 지나면 다음 조회 때 지운다.
  }
}
