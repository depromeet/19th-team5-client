import { useEffect, useEffectEvent } from 'react';

/** 단계가 끝나거나 연습을 건너뛰면 대기 중인 자동 이동도 취소한다. */
export function useTutorialTimer(delay: number | null, onElapsed: () => void) {
  const elapsed = useEffectEvent(onElapsed);
  useEffect(() => {
    if (delay === null) return;
    const timer = window.setTimeout(() => elapsed(), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);
}
