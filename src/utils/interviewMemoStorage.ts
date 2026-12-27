import { getMemoKey } from '@/stores/interview-room/interviewMemoStore';
import type { InterviewPart } from '@/types/interview-room/interviewRoom';
import type { InterviewMemo } from '@/types/interview-room/memo';

const prefix = 'moing:interview-memos:v1:';
/** 평가 마감(면접 당일 자정)이 지나면 쓸 일이 없다. 넉넉히 이틀 뒤 지운다. */
const keepFor = 2 * 24 * 60 * 60_000;

/** 평가표에서 다시 볼 메모. 메모를 남긴 질문 문구를 함께 둔다. */
export type StoredInterviewMemo = InterviewMemo & { title?: string };

type StoredMemos = {
  savedAt: number;
  /** 면접자 닉네임별 메모. 실시간 참가자 ID와 예약 ID를 잇는 값이 없어 닉네임으로 묶는다. */
  byNickname: Record<string, Record<string, StoredInterviewMemo>>;
  /** 면접 중 두 사람 이상이 함께 쓴 닉네임. 누구의 메모인지 알 수 없어 평가표에 붙이지 않는다. */
  ambiguous: string[];
};

const parts: readonly string[] = ['common', 'custom', 'free'];

function storageKey(email: string, roomId: string) {
  return `${prefix}${JSON.stringify([email, roomId])}`;
}

function toMemo(value: unknown): StoredInterviewMemo | undefined {
  if (!value || typeof value !== 'object') return;
  const { part, questionNumber, text, title } = value as Record<
    string,
    unknown
  >;
  if (
    typeof part === 'string' &&
    parts.includes(part) &&
    typeof questionNumber === 'number' &&
    typeof text === 'string'
  )
    return {
      part: part as InterviewPart,
      questionNumber,
      text,
      ...(typeof title === 'string' && { title }),
    };
}

function read(key: string): StoredMemos | undefined {
  const raw = localStorage.getItem(key);
  if (raw === null) return;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') return;
  const { savedAt, byNickname, ambiguous } = parsed as Record<string, unknown>;
  if (
    typeof savedAt !== 'number' ||
    !byNickname ||
    typeof byNickname !== 'object'
  )
    return;
  return {
    savedAt,
    byNickname: Object.fromEntries(
      Object.entries(byNickname).map(([nickname, memos]) => [
        nickname,
        Object.fromEntries(
          Object.entries(memos && typeof memos === 'object' ? memos : {})
            .map(([memoKey, memo]) => [memoKey, toMemo(memo)] as const)
            .filter((entry): entry is [string, StoredInterviewMemo] =>
              Boolean(entry[1]),
            ),
        ),
      ]),
    ),
    // 겹친 닉네임 목록이 없던 예전 저장본은 겹친 닉네임이 없는 것으로 본다.
    ambiguous: Array.isArray(ambiguous)
      ? ambiguous.filter((name): name is string => typeof name === 'string')
      : [],
  };
}

function write(key: string, stored: StoredMemos) {
  localStorage.setItem(key, JSON.stringify({ ...stored, savedAt: Date.now() }));
}

function pruneExpired(now: number) {
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index);
    if (!key?.startsWith(prefix)) continue;
    try {
      const stored = read(key);
      if (!stored || now - stored.savedAt > keepFor)
        localStorage.removeItem(key);
    } catch {
      localStorage.removeItem(key);
    }
  }
}

/**
 * 면접 중 메모를 이 브라우저에 남긴다. 내용을 비우면 그 메모를 지운다.
 * 메모 API가 생기면 서버 저장으로 바꾼다.
 */
export function saveInterviewMemo(
  email: string,
  roomId: string,
  nickname: string,
  memo: StoredInterviewMemo,
) {
  try {
    const key = storageKey(email, roomId);
    const stored = read(key) ?? {
      savedAt: Date.now(),
      byNickname: {},
      ambiguous: [],
    };
    const memoKey = getMemoKey(memo);
    const { [memoKey]: _, ...others } = stored.byNickname[nickname] ?? {};
    const text = memo.text.trim();
    const memos = text ? { ...others, [memoKey]: { ...memo, text } } : others;
    write(key, {
      ...stored,
      byNickname: { ...stored.byNickname, [nickname]: memos },
    });
  } catch {
    // 저장소가 막혀 있으면 면접 중 화면의 메모만 남는다.
  }
}

/**
 * 면접 중 같은 닉네임의 면접자가 둘 이상 보였다고 남긴다. 한 번 겹친 닉네임은
 * 나중에 한 명만 남아도 그 메모를 평가표에 붙이지 않는다.
 */
export function markAmbiguousNicknames(
  email: string,
  roomId: string,
  nicknames: readonly string[],
) {
  try {
    const key = storageKey(email, roomId);
    const stored = read(key) ?? {
      savedAt: Date.now(),
      byNickname: {},
      ambiguous: [],
    };
    const added = nicknames.filter((name) => !stored.ambiguous.includes(name));
    if (added.length === 0) return;
    write(key, { ...stored, ambiguous: [...stored.ambiguous, ...added] });
  } catch {
    // 저장소가 막혀 있으면 평가표에도 메모가 남지 않는다.
  }
}

/**
 * 이 브라우저에 남긴 자유 메모 다음 번호. 새로고침하면 면접 중 메모 목록은 비지만
 * 저장한 자유 메모는 남아 있으므로, 같은 번호로 덮어쓰지 않게 이어서 센다.
 */
export function getNextStoredFreeMemoNumber(
  email: string,
  roomId: string,
  nickname: string,
) {
  try {
    const memos = read(storageKey(email, roomId))?.byNickname[nickname] ?? {};
    return (
      1 +
      Math.max(
        0,
        ...Object.values(memos)
          .filter((memo) => memo.part === 'free')
          .map((memo) => memo.questionNumber),
      )
    );
  } catch {
    return 1;
  }
}

/** 면접자 닉네임별 메모. 읽을 수 없으면 빈 객체 */
export function loadInterviewMemos(
  email: string,
  roomId: string,
): Record<string, StoredInterviewMemo[]> {
  try {
    pruneExpired(Date.now());
    const stored = read(storageKey(email, roomId));
    return Object.fromEntries(
      Object.entries(stored?.byNickname ?? {})
        .filter(([nickname]) => !stored?.ambiguous.includes(nickname))
        .map(([nickname, memos]) => [nickname, Object.values(memos)]),
    );
  } catch {
    return {};
  }
}
