import { globalStyle, style } from '@vanilla-extract/css';
import * as gnb from '@/components/common/GNB.css';
import { color, gradient, radius, space, typography } from '@/styles/token';

/** HUD 위치는 Figma(1920×1080, GNB 80px 아래 기준) 값을 따른다. */
const sideInset = '68px';
const mobile = '(max-width: 700px)';

export const worldChat = style({
  position: 'absolute',
  left: sideInset,
  bottom: space[32],
  '@media': {
    [mobile]: {
      left: space[16],
      bottom: space[12],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

/**
 * 키오스크 사용 안내의 기본 위치(Figma). 3D 씬이 키오스크 위 좌표를 알려주면 그 위 24px로 옮겨 가고,
 * 3D를 쓸 수 없을 때만 이 자리에 있다.
 */
export const kioskPrompt = style({
  position: 'absolute',
  top: '380px',
  left: '560px',
  '@media': {
    '(max-width: 800px)': {
      top: '52%',
      left: '50%',
      transform: 'translateX(-50%)',
    },
  },
});

export const float = style({
  position: 'absolute',
  zIndex: 2,
  right: 'clamp(16px,4vw,68px)',
  bottom: 32,
  maxWidth: 'calc(100% - 32px)',
  maxHeight: 'calc(100% - 48px)',
  '@media': {
    '(max-width:700px)': { bottom: 76, maxHeight: 'calc(100% - 94px)' },
    '(max-height:550px)': { overflowY: 'auto', padding: 5 },
  },
});
/** 높이가 좁아 float이 스크롤되면 넘친 배지가 잘리므로, 배지가 걸치는 만큼 띄운다. */
export const clock = style({
  '@media': {
    '(max-height:550px)': { margin: `${space[16]} ${space[24]} 0 0` },
  },
});
export const status = style({
  padding: 16,
  background: 'white',
  borderRadius: 16,
});
export const sceneError = style({
  position: 'absolute',
  left: 16,
  top: 16,
  maxWidth: 'min(360px, 85vw)',
  background: 'white',
  borderRadius: 12,
  padding: 12,
  color: color.neutral[700],
  '@media': { [mobile]: { top: space[64] } },
});

export const memberHeader = style({ color: color.neutral[900] });
globalStyle(`${memberHeader} ${gnb.ticket}`, {
  justifyContent: 'center',
  background: color.neutral[25],
  color: '#2A2068',
});
globalStyle(`${memberHeader} ${gnb.ticketIcon}`, { display: 'none' });
globalStyle(`${memberHeader} ${gnb.ticketCount}`, {
  background: gradient.text.inkViolet,
  backgroundClip: 'text',
  color: 'transparent',
});
globalStyle(`${memberHeader} button${gnb.filledButton}:enabled`, {
  background: gradient.button.primary,
});

export const nameplate = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  height: 44,
  paddingInline: space[16],
  borderRadius: radius[12],
  background: color.neutral[0],
  color: color.primary[500],
  whiteSpace: 'nowrap',
  userSelect: 'none',
});

globalStyle(`div:has(> .${nameplate})`, { pointerEvents: 'none' });

export const hiddenDoor = style({ display: 'none' });

export const exitPowder = style({
  position: 'absolute',
  top: space[24],
  left: '50%',
  transform: 'translateX(-50%)',
});

export const practiceButton = style({
  position: 'absolute',
  left: space[16],
  top: 116,
  zIndex: 1,
  '@media': {
    [mobile]: { top: space[16] },
  },
});
