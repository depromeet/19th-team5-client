import { useEffect, useEffectEvent, useRef } from 'react';

/** 확인창에 머문 시간은 제외한다. 단계가 바뀌면 이전에 남은 시간도 버린다. */
export function useTutorialTimer(
  delay: number | null,
  onElapsed: () => void,
  paused = false,
) {
  const elapsed = useEffectEvent(onElapsed);
  const remaining = useRef(delay);
  useEffect(() => {
    remaining.current = delay;
  }, [delay]);

  useEffect(() => {
    if (paused || delay === null) return;
    const duration = remaining.current ?? delay;
    const end = Date.now() + duration;
    const timer = window.setTimeout(() => elapsed(), duration);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, end - Date.now());
    };
  }, [delay, paused]);
}
