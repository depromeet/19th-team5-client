import { globalStyle, style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';

/**
 * 면접자 면접방 HUD 위치. Figma(1920×1080, 면접자 UT 수정안) 값을 따른다.
 * 3D 면접장은 z-index 0, HUD는 1에 두어 HUD가 늘 씬 위에 온다.
 */

export const scene = style({
  position: 'absolute',
  inset: 0,
  zIndex: 0,
});

export const loading = style({
  position: 'absolute',
  inset: 0,
  zIndex: 2,
});

export const participants = style({
  position: 'absolute',
  top: '34px',
  left: '36px',
  zIndex: 1,
});

/** 위쪽 가운데 카드와 안내. 빈 곳은 클릭이 3D 씬까지 닿도록 통과시킨다. */
export const topCenter = style({
  position: 'absolute',
  top: '139px',
  right: 0,
  left: 0,
  zIndex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[12],
  pointerEvents: 'none',
});

globalStyle(`${topCenter} > *`, {
  pointerEvents: 'auto',
});

/** 참여 안내에서 내 닉네임을 강조하는 색. 튜토리얼의 면접 연습 화면이 쓴다. */
export const myName = style({ color: color.primary[500] });

/** Figma(면접자 면접실): 면접자 화면은 참여 안내와 질문 카드를 위에서 34px에 둔다. */
export const intervieweeTopCenter = style({ top: '34px' });

/** 질문 카드 위 한 줄. 예) 면접관 느긋한 여우 → 나에게 질문 */
export const recipient = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[8],
});

export const arrow = style({ color: color.neutral[400] });

/** 질문 카드 위 한 줄에서 '나'를 강조하는 색 */
export const me = style({ color: color.primary[500] });

/**
 * 앉기 안내의 기본 위치. 3D 씬이 내 자리 위 좌표를 알려주면 그 위로 옮겨 가고,
 * 씬을 불러오는 중이거나 3D를 쓸 수 없을 때만 이 자리에 있다.
 */
export const seatPrompt = style({
  position: 'absolute',
  top: '600px',
  left: '50%',
  zIndex: 1,
  transform: 'translateX(-50%)',
});

export const dock = style({
  position: 'absolute',
  bottom: space[24],
  left: '50%',
  zIndex: 1,
  transform: 'translateX(-50%)',
});

export const interviewerParticipants = style([
  participants,
  { maxHeight: 'max(145px, calc(100dvh - 540px))', overflowY: 'auto' },
]);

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
