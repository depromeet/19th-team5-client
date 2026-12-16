/** 양 끝에서 반대편으로 순환하는 목록의 이전·다음 위치. */
export function getAdjacentIndices(index: number, count: number) {
  const last = count - 1;

  return {
    previous: index === 0 ? last : index - 1,
    next: index === last ? 0 : index + 1,
  };
}
