import type { InterviewRole } from '@/types/interview/interview';

// 가입 직후 튜토리얼을 출입증별로 한 번만 자동으로 연다.
function entryKey(issuedAt: number) {
  return `moing:tutorial:${issuedAt}`;
}

export function hasEnteredTutorial(issuedAt: number) {
  try {
    return localStorage.getItem(entryKey(issuedAt)) === '1';
  } catch {
    return false;
  }
}

export function markTutorialEntered(issuedAt: number) {
  try {
    localStorage.setItem(entryKey(issuedAt), '1');
  } catch {
    // 저장소가 차단된 브라우저에서도 연습은 가능하다.
  }
}

// 출입증으로 처음 입장했는지와 실제로 어디까지 마쳤는지는 별개다.
// 출입증이 없는 회원은 비회원 기록을 읽거나 덮어쓰지 않는다.
export type TutorialOwner = number | 'guest' | undefined;

function progressStorage(owner: number | 'guest') {
  return owner === 'guest'
    ? { storage: sessionStorage, key: 'moing:tutorial:guest:role' }
    : { storage: localStorage, key: `${entryKey(owner)}:role` };
}

export function readCompletedRole(owner: TutorialOwner): InterviewRole | null {
  if (owner === undefined) return null;
  try {
    const { storage, key } = progressStorage(owner);
    const value = storage.getItem(key);
    return value === 'interviewee' || value === 'interviewer' ? value : null;
  } catch {
    return null;
  }
}

export function saveCompletedRole(
  role: InterviewRole | null,
  owner: TutorialOwner,
) {
  if (owner === undefined) return;
  try {
    const { storage, key } = progressStorage(owner);
    if (role) storage.setItem(key, role);
    else storage.removeItem(key);
  } catch {
    // 저장소가 차단돼도 현재 연습은 이어간다.
  }
}
