// 이전 로비 투어에서 사용하던 회원별 저장 키를 유지한다.
function entryKey(email: string) {
  return `moing:lobby-tour:${email}`;
}

export function hasCompletedLobbyTutorial(email: string) {
  try {
    return localStorage.getItem(entryKey(email)) === '1';
  } catch {
    return false;
  }
}

export function markLobbyTutorialCompleted(email: string) {
  try {
    localStorage.setItem(entryKey(email), '1');
  } catch {
    // 저장소가 차단되어도 현재 로비의 안내는 닫을 수 있다.
  }
}
