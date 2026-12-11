import { IconILowercaseSerifCircleLine } from '@karrotmarket/react-monochrome-icon';
import { useEffect, useRef } from 'react';
import { Timer } from '@/components/common/Timer';
import { visuallyHidden } from '@/styles/a11y.css';
import * as styles from './RoomStatus.css';

type RoomStatusProps = {
  title: string;
  remainingSeconds?: number;
  className?: string;
};

/** 포인터에 가까운 테두리를 비추고, 멀어지면 왼쪽 위의 은은한 빛으로 돌아간다. */
function useStatusGlow() {
  const lightRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const restAngle = -45;
    let angle = restAngle;
    let intensity = 0.45;
    let pointer: { x: number; y: number } | null = null;
    let frameId = 0;
    let previousTime = 0;

    function draw(now: number) {
      if (!light) return;
      frameId = 0;
      const bounds = light.getBoundingClientRect();
      let targetAngle = restAngle;
      let targetIntensity = 0.45;

      if (pointer) {
        const x = pointer.x - bounds.left - bounds.width / 2;
        const y = pointer.y - bounds.top - bounds.height / 2;
        const distance = Math.hypot(
          Math.max(Math.abs(x) - bounds.width / 2, 0),
          Math.max(Math.abs(y) - bounds.height / 2, 0),
        );
        const proximity = Math.max(0, 1 - distance / 250);
        if (proximity > 0) {
          targetAngle = (Math.atan2(y, x) * 180) / Math.PI + 90;
          targetIntensity += 0.55 * proximity * proximity * (3 - 2 * proximity);
        }
      }

      const delta = ((targetAngle - angle + 540) % 360) - 180;
      const elapsed = previousTime ? Math.min(now - previousTime, 50) : 16;
      const blend = 1 - Math.exp(-elapsed / 125);
      angle = (angle + delta * blend + 360) % 360;
      intensity += (targetIntensity - intensity) * blend;
      light.style.setProperty('--room-status-light-angle', `${angle}deg`);
      light.style.setProperty('--room-status-light-intensity', `${intensity}`);

      if (
        Math.abs(delta) > 0.1 ||
        Math.abs(targetIntensity - intensity) > 0.001
      ) {
        previousTime = now;
        frameId = requestAnimationFrame(draw);
      } else {
        previousTime = 0;
      }
    }

    function wake() {
      if (!frameId && !reducedMotion.matches && !document.hidden) {
        frameId = requestAnimationFrame(draw);
      }
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    }

    function reset() {
      pointer = null;
      cancelAnimationFrame(frameId);
      frameId = 0;
      previousTime = 0;
      if (reducedMotion.matches) {
        angle = restAngle;
        intensity = 0.45;
        light?.style.removeProperty('--room-status-light-angle');
        light?.style.removeProperty('--room-status-light-intensity');
      } else {
        wake();
      }
    }

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', reset);
    window.addEventListener('resize', wake);
    document.documentElement.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', reset);
    reducedMotion.addEventListener('change', reset);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', reset);
      window.removeEventListener('resize', wake);
      document.documentElement.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', reset);
      reducedMotion.removeEventListener('change', reset);
    };
  }, []);

  return lightRef;
}

/** 대기 안내와 남은 시간. 방 이름은 툴팁과 보조기기용 텍스트로 유지한다. */
export function RoomStatus({
  title,
  remainingSeconds,
  className,
}: RoomStatusProps) {
  const lightRef = useStatusGlow();

  return (
    <div
      className={[styles.status, className].filter(Boolean).join(' ')}
      title={title}
    >
      <span ref={lightRef} className={styles.light} aria-hidden='true' />
      <span className={visuallyHidden}>{title}</span>
      <h2 className={styles.statusTitle}>
        <IconILowercaseSerifCircleLine
          className={styles.infoIcon}
          size={20}
          aria-hidden='true'
        />
        잠시 면접 대기 중입니다
      </h2>
      {remainingSeconds !== undefined && (
        <Timer
          className={styles.timer}
          tone='dark'
          label='면접 시작까지'
          seconds={remainingSeconds}
        />
      )}
    </div>
  );
}
