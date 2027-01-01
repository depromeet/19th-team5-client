import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { toast } from '@/components/common/Toast.css';
import { color, space } from '@/styles/token';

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

/** 연결 상태 안내. 다시 연결하는 동안에는 면접장 HUD 대신 이 문구만 위쪽 가운데에 뜬다. */
export const status = style([
  toast,
  {
    position: 'absolute',
    top: '139px',
    left: '50%',
    zIndex: 1,
    transform: 'translateX(-50%)',
  },
]);

export const retry = style({
  position: 'absolute',
  top: '205px',
  left: '50%',
  zIndex: 1,
  transform: 'translateX(-50%)',
});

/** 오른쪽 위 나가기 아이콘. Figma: 48×48, 위 34px · 오른쪽 36px, 아이콘은 neutral 700 */
export const exit = style({
  position: 'absolute',
  top: '34px',
  right: '36px',
  zIndex: 1,
  color: color.neutral[700],
  ':focus-visible': {
    outline: `2px solid ${color.primary[500]}`,
    outlineOffset: space[4],
  },
});

export const pending = style({
  display: 'grid',
  placeItems: 'center',
  height: '100dvh',
  background: color.neutral[900],
});
