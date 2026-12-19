import { globalStyle, style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import { color, space, typography } from '@/styles/token';

/** HUD 위치는 Figma(1920×1080, GNB 80px 아래 기준) 값을 따른다. */
const sideInset = '68px';
const mobile = '(max-width: 700px)';
const phone = '(max-width: 527px)';
const shortScreen = '(max-height: 740px)';

export const notice = style({
  position: 'absolute',
  top: space[24],
  right: sideInset,
  '@media': {
    [mobile]: {
      right: space[16],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

export const upcoming = style({
  position: 'absolute',
  right: sideInset,
  bottom: space[48],
  '@media': {
    [mobile]: {
      right: space[16],
      bottom: space[80],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

/** 높이가 좁으면 알림과 예약 카드가 월드 채팅 위에서 함께 스크롤된다. */
export const interviewCards = style({
  display: 'contents',
  '@media': {
    [shortScreen]: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end',
      position: 'absolute',
      top: space[16],
      right: sideInset,
      maxWidth: `calc(100% - 2 * ${space[16]})`,
      maxHeight: `calc(100% - ${space[16]} - ${space[80]})`,
      gap: space[12],
      overflowY: 'auto',
      overscrollBehaviorY: 'contain',
    },
    [`${shortScreen} and ${mobile}`]: { right: space[16] },
  },
});

globalStyle(`${interviewCards} > :is(${notice}, ${upcoming})`, {
  '@media': {
    [shortScreen]: { position: 'static', flexShrink: 0, maxWidth: '100%' },
  },
});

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

export const restart = style([
  button({ variant: 'outline', size: 'small' }),
  {
    position: 'absolute',
    left: sideInset,
    bottom: '104px',
    textDecoration: 'none',
    selectors: {
      [`${worldChat}:not(:has(> button)) + &`]: { display: 'none' },
    },
    '@media': {
      [mobile]: {
        left: 'auto',
        right: space[16],
        bottom: space[24],
      },
      [phone]: { left: space[16], right: 'auto', bottom: space[80] },
    },
  },
]);

// 좁은 폰에서는 채팅 미리보기를 줄이지 않고 그 위에 다시 하기를 둔다.
globalStyle(`.${interviewCards}:has(~ .${restart})`, {
  '@media': { [phone]: { maxHeight: 'calc(100% - 140px)' } },
});
globalStyle(`.${interviewCards}:has(~ .${restart}) > .${upcoming}`, {
  '@media': { [phone]: { bottom: '124px' } },
});

/**
 * 키오스크 사용 안내의 기본 위치(Figma). 3D 씬이 키오스크 위 좌표를 알려주면 그 위 24px로 옮겨 가고,
 * 씬을 불러오는 중이거나 3D를 쓸 수 없을 때만 이 자리에 있다.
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
  padding: 5,
  '@media': {
    '(max-width:700px)': { bottom: 76, maxHeight: 'calc(100% - 94px)' },
    '(max-height:550px)': { overflowY: 'auto' },
  },
});
globalStyle(`.${float}:has(~ .${restart}):not(:has(> button))`, {
  '@media': {
    [phone]: {
      bottom: '120px',
      maxHeight: 'calc(100% - 136px)',
      overflowY: 'auto',
    },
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
});

export const tour = style({
  selectors: {
    'dialog&': {
      width: 'min(330px, 90vw)',
      position: 'fixed',
      padding: space[20],
      margin: 'auto',
      wordBreak: 'keep-all',
    },
    'dialog&[data-movement="true"]': {
      margin: 0,
      left: space[24],
      top: '104px',
    },
    '&[data-movement="true"]::backdrop': {
      background: `${color.neutral[900]}26`,
    },
  },
  '@media': {
    '(max-height: 520px)': {
      selectors: {
        'dialog&': { padding: space[12] },
        'dialog&[data-movement="true"]': { top: space[12], left: space[12] },
      },
    },
  },
});

export const tourFooter = style({
  alignItems: 'center',
  '@media': {
    '(max-height: 600px)': {
      selectors: { [`${tour} &`]: { marginTop: space[16] } },
    },
  },
});

export const tourStepper = style({
  marginRight: 'auto',
});

export const tourTarget = style({
  outline: `3px solid ${color.neutral[0]}`,
  outlineOffset: 3,
  selectors: {
    [`${upcoming}&`]: { maxWidth: `calc(100vw - 2 * ${space[16]})` },
  },
});

// 작은 가로 화면에서는 예약 카드를 스크롤하지 않아도 보이도록 안내와 나란히 놓는다.
const landscape = '(max-height: 520px) and (min-width: 520px)';
globalStyle(`.${tour} h2, .${upcoming}.${tourTarget} h2`, {
  '@media': { '(max-height: 520px)': { ...typography.title } },
});
globalStyle(`.${tour} p, .${upcoming}.${tourTarget} p`, {
  '@media': { '(max-height: 520px)': { ...typography.bodyS } },
});
globalStyle(`dialog.${tour}, .${interviewCards} > .${upcoming}.${tourTarget}`, {
  '@media': {
    [landscape]: { maxWidth: 'calc(50vw - 24px)' },
  },
});
globalStyle(`.${interviewCards}:has(.${tourTarget})`, {
  '@media': {
    [landscape]: {
      top: space[8],
      right: space[16],
      maxHeight: 'calc(100% - 16px)',
    },
  },
});
globalStyle(`.${interviewCards}:has(.${tourTarget}) ~ .${worldChat}`, {
  '@media': {
    [landscape]: { left: space[16], maxWidth: 'calc(50vw - 24px)' },
  },
});
globalStyle(`aside.${upcoming}.${tourTarget}`, {
  '@media': {
    [landscape]: { padding: space[12], gap: space[8] },
  },
});
