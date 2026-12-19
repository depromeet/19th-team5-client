import { IconArrowClockwiseOvalLine } from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import type { Avatar } from '@/types/signup';
import { avatars } from '@/utils/signup/avatarDraft';
import * as styles from '../../SignupLayout.css';

const AvatarModel = lazy(() => import('./AvatarModel'));

export function AvatarPreview({ avatar }: { avatar: Avatar }) {
  const drag = useRef({ x: 0, angle: 0 });
  const [angle, setAngle] = useState(0);
  const [viewer, setViewer] = useState<
    'idle' | 'loading' | 'ready' | 'unavailable'
  >('idle');
  const onReady = useCallback(() => setViewer('ready'), []);
  const portrait = (
    <img
      className={styles.avatarPreview}
      draggable={false}
      src={`/images/signup/${avatar}.png`}
      alt={`${avatars[avatar]} 전신 미리보기`}
    />
  );
  if (viewer === 'unavailable') return portrait;
  function turn(degrees: number) {
    if (viewer === 'idle') {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) {
        setViewer('unavailable');
        return;
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      setViewer('loading');
    }
    setAngle(((Math.round(degrees) % 360) + 360) % 360);
  }
  return (
    <SceneBoundary fallback={portrait}>
      <div
        className={styles.turntable}
        role='slider'
        aria-label='아바타 좌우 돌려보기'
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={angle}
        aria-valuetext={`${angle}도`}
        tabIndex={0}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, angle };
          turn(angle);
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
        {viewer !== 'ready' && portrait}
        {viewer !== 'idle' && (
          <Suspense fallback={null}>
            <AvatarModel avatar={avatar} angle={angle} onReady={onReady} />
          </Suspense>
        )}
        <span className={styles.rotate}>
          <IconArrowClockwiseOvalLine size={34} aria-hidden />
          {viewer === 'loading' ? '불러오는 중…' : '드래그해서 돌려보기'}
        </span>
      </div>
    </SceneBoundary>
  );
}
