import { useEffect, useState } from 'react';
import { useCountdown } from '@/hooks/common/useCountdown';

/** 연습 또는 확인창으로 멈춘 구간은 카운트다운에서 제외한다. */
export function usePracticeCountdown(seconds: number, paused = false) {
  const [startedAt, setStartedAt] = useState(Date.now);
  const remaining = useCountdown(seconds, startedAt, !paused);
  useEffect(() => {
    if (!paused) return;
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      setStartedAt((previous) => previous + duration);
    };
  }, [paused]);
  return remaining;
}
