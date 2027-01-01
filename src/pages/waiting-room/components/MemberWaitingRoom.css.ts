import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { color } from '@/styles/token';
import { startCountdown } from '../WaitingRoomPage.css';

/**
 * 면접자의 면접 단계 화면. 3D 면접장이 화면을 가득 채우고 HUD가 그 위에 뜬다.
 * 3D 씬은 z-index 0, HUD는 1에 두어 DOM 순서와 상관없이 HUD가 씬 위에 온다.
 * 위치는 Figma(1920×1080, 면접자 UT 수정안) 값을 따른다.
 */
export const room = recipe({
  base: {
    position: 'relative',
    height: '100dvh',
    overflow: 'hidden',
    isolation: 'isolate',
    background: color.neutral[200],
  },
  variants: {
    /** 면접이 끝나면 3D 면접장을 내리고 남색 배경 위에 종료 카드를 띄운다. */
    finished: { true: { background: color.neutral[900] } },
  },
});

export const countdown = style({
  position: 'absolute',
  inset: 0,
  zIndex: 3,
  display: 'grid',
  gridTemplateRows: 'auto 1fr',
});

export const countdownStage = style([startCountdown, { position: 'relative' }]);
export const pending = style({
  display: 'grid',
  placeItems: 'center',
  height: '100dvh',
  background: color.neutral[900],
});
