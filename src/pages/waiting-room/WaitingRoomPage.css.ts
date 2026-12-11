import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { micStatus } from './components/MicDock.css';

/** HUD 위치는 Figma(1920×1080, GNB 80px 아래 기준) 값을 따른다. */

export const participants = style({
  position: 'absolute',
  top: '26px',
  left: '108px',
  '@media': {
    '(max-width: 1360px)': { left: space[24] },
    '(max-width: 1040px)': { top: space[80], left: space[16] },
    '(max-width: 600px)': { maxWidth: `calc(100% - ${space[32]})` },
  },
});

export const status = style({
  position: 'absolute',
  top: space[24],
  left: '50%',
  transform: 'translateX(-50%)',
});

/**
 * 말 걸기 안내의 기본 위치(Figma). 3D 씬이 김대리 머리 위 좌표를 알려주면 그 위 24px로 옮겨 가고,
 * 씬을 불러오는 중이거나 3D를 쓸 수 없을 때만 이 자리에 있다.
 */
export const npcPrompt = style({
  position: 'absolute',
  top: '343px',
  left: '50%',
  transform: 'translateX(-50%)',
});

/** 면접 시작 직전 카운트다운. 씬 전체를 어둡게 덮고 가운데에 숫자를 띄운다. */
export const startCountdown = style({
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  background: 'rgb(18 23 28 / 40%)',
});

export const dock = style({
  position: 'absolute',
  bottom: space[32],
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 600px)': {
      left: space[16],
      bottom: space[16],
      transform: 'none',
    },
  },
});

/** Figma: 우측 68px · 하단 32px */
export const documentPeek = style({
  selectors: { 'section&': { position: 'absolute' } },
  right: '68px',
  bottom: space[32],
  '@media': {
    '(max-width: 700px)': { right: space[16], bottom: space[16] },
  },
});

export const memberDock = style([
  dock,
  {
    display: 'flex',
    alignItems: 'center',
    gap: space[8],
    paddingRight: space[12],
    borderRadius: radius[24],
    background: color.neutral[0],
  },
]);

// 작은 화면에서는 마이크 버튼의 접근성 이름을 유지하고, 반복되는 라벨 자리만 줄인다.
globalStyle(`${memberDock} .${micStatus}`, {
  '@media': { '(max-width: 420px)': { display: 'none' } },
});

export const memberExit = style({
  position: 'absolute',
  right: space[24],
  top: space[24],
  '@media': {
    '(max-width: 600px)': {
      top: 'auto',
      right: space[16],
      bottom: `calc(${space[16]} + ${space[80]} + ${space[8]})`,
    },
  },
});

export const memberNotice = style({
  position: 'absolute',
  left: '50%',
  bottom: space[80],
  transform: 'translateX(-50%)',
  background: color.neutral[0],
  borderRadius: radius[12],
  padding: space[12],
});

export const voiceHint = style({
  ...typography.caption,
  position: 'absolute',
  bottom: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  margin: 0,
  marginBottom: space[4],
  borderRadius: radius.full,
  padding: `${space[4]} ${space[12]}`,
  background: color.neutral[0],
  color: color.neutral[700],
  whiteSpace: 'nowrap',
  '@media': { '(max-width: 420px)': { left: 0, transform: 'none' } },
});

export const demoStart = style({
  position: 'absolute',
  right: `calc(${space[24]} + ${space[48]} + ${space[8]})`,
  top: space[24],
  '@media': {
    '(max-width: 1040px)': {
      top: 'auto',
      bottom: `calc(${space[32]} + ${space[80]} + ${space[8]})`,
      right: space[16],
    },
    '(max-width: 600px)': {
      bottom: `calc(${space[16]} + ${space[80]} + ${space[48]} + ${space[16]})`,
    },
  },
});
