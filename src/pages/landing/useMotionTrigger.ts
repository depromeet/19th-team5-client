import { useEffect, useRef } from 'react';

/**
 * 요소가 화면에 보이는 동안 data-motion='on'을 붙인다.
 * 랜딩 모션은 이 속성이 있을 때만 재생해, 섹션이 보일 때마다 0초부터 시작하고 화면 밖에서는 멈춘다.
 */
export function useMotionTrigger<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        element.dataset.motion = entry.isIntersecting ? 'on' : 'off';
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}
