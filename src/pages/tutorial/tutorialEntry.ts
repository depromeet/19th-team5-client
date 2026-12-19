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
