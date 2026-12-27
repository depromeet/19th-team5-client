import { IconArrowClockwiseOvalFill } from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import type { Avatar } from '@/types/signup';
import { avatars } from '@/utils/signup/avatarDraft';
import * as styles from '../../SignupLayout.css';

const AvatarModel = lazy(() => import('./AvatarModel'));

export function AvatarPreview({ avatar }: { avatar: Avatar }) {
  const drag = useRef({ x: 0, angle: 0 });
  const [angle, setAngle] = useState(0);
  const [supported] = useState(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  });
  const [loaded, setLoaded] = useState<Avatar | null>(null);
  const ready = loaded === avatar;
  const onReady = useCallback(() => setLoaded(avatar), [avatar]);
  const portrait = (
    <img
      className={styles.avatarPreview}
      draggable={false}
      src={`/images/signup/${avatar}.png`}
      alt={`${avatars[avatar]} 전신 미리보기`}
    />
  );
  if (!supported) return portrait;
  function turn(degrees: number) {
    setAngle(((Math.round(degrees) % 360) + 360) % 360);
  }
  return (
    <SceneBoundary fallback={portrait}>
      <div
        className={styles.turntable}
        role='slider'
        title='드래그해서 돌려보기'
        aria-label={`${avatars[avatar]} 좌우 돌려보기`}
        aria-busy={!ready}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={angle}
        aria-valuetext={`${angle}도`}
        tabIndex={0}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, angle };
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId))
            turn(
              drag.current.angle +
                (360 * (e.clientX - drag.current.x)) /
                  e.currentTarget.clientWidth,
            );
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') turn(angle - 15);
          else if (e.key === 'ArrowRight' || e.key === 'ArrowUp')
            turn(angle + 15);
          else if (e.key === 'Home') turn(0);
          else if (e.key === 'End') turn(359);
          else return;
          e.preventDefault();
        }}
      >
        <Suspense fallback={null}>
          <AvatarModel avatar={avatar} angle={angle} onReady={onReady} />
        </Suspense>
        <span className={styles.rotate}>
          {ready && <IconArrowClockwiseOvalFill size={32} aria-hidden />}
          {!ready && '불러오는 중…'}
        </span>
      </div>
    </SceneBoundary>
  );
}
