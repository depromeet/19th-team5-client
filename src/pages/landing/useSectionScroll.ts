import { useEffect, useRef } from 'react';

// 연속으로 휠을 돌릴 때도 입력 사이에 scrollend가 발생할 수 있다.
const scrollIdleMs = 120;

function alignSection(sections: HTMLElement[], delta: number) {
  // 진행 방향으로만, 직전 이동량과 화면 높이의 1/3 중 작은 거리까지만 보정한다.
  const direction = Math.sign(delta);
  const limit = Math.min(Math.abs(delta), window.innerHeight / 3);
  const distances = sections.map(
    (section) => Math.round(section.getBoundingClientRect().top) * direction,
  );
  if (distances.includes(0)) return;

  const nearest = Math.min(...distances.filter((distance) => distance > 0));
  if (nearest <= limit) window.scrollBy({ top: nearest * direction });
}

export function useSectionScroll() {
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!pageRef.current) return;
    const sections = Array.from(pageRef.current.querySelectorAll('section'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let previousY = window.scrollY;
    let timer: number;

    function handleScrollEnd() {
      window.clearTimeout(timer);
      const y = window.scrollY;
      const delta = y - previousY;
      previousY = y;
      if (!delta || reducedMotion.matches) return;

      timer = window.setTimeout(() => {
        if (window.scrollY === y) alignSection(sections, delta);
      }, scrollIdleMs);
    }

    document.addEventListener('scrollend', handleScrollEnd);
    return () => {
      document.removeEventListener('scrollend', handleScrollEnd);
      window.clearTimeout(timer);
    };
  }, []);

  return pageRef;
}
