import { globalStyle, style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';

export const dialog = style({
  maxWidth: `calc(100vw - 2 * ${space[16]})`,
  maxHeight: `calc(100dvh - 2 * ${space[16]})`,
  selectors: {
    'dialog&::backdrop': { background: color.neutral[900] },
  },
  '@media': {
    '(max-width: 600px)': { padding: space[24] },
    '(max-width: 400px)': { padding: space[16] },
  },
});

// D-10-1의 중심은 화면 높이의 55% 지점이다.
export const leaveDialog = style([
  dialog,
  {
    top: '10dvh',
    maxHeight: `calc(90dvh - 2 * ${space[16]})`,
  },
]);

export const title = style({ textAlign: 'center', position: 'relative' });
export const description = style({
  textAlign: 'center',
  position: 'relative',
  selectors: {
    [`${dialog} h2 + &`]: {
      lineHeight: '26px',
      color: color.neutral[500],
      marginTop: space[8],
    },
  },
});

globalStyle(`${dialog} button`, {
  position: 'relative',
  '@media': {
    '(max-width: 420px)': { paddingInline: space[8] },
  },
});

// 원본 크기가 들어갈 때만 SVG 윤곽선을 쓴다. 작은 화면과 고대비 모드에서는 일반 텍스트를 사용한다.
const desktop =
  '(min-width: 632px) and (min-height: 400px) and (forced-colors: none)';
export const designed = style({
  '@media': {
    [desktop]: {
      selectors: {
        'dialog&': {
          background: 'transparent',
          boxShadow: 'none',
          overflow: 'visible',
        },
      },
    },
  },
});
globalStyle(`${designed} button`, {
  '@media': { [desktop]: { background: 'transparent' } },
});
export const symbols = style({ position: 'absolute', width: 0, height: 0 });
export const art = style({
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  width: '100%',
  height: '100%',
  display: 'none',
  '@media': {
    [desktop]: { selectors: { [`${designed} &`]: { display: 'block' } } },
  },
});
export const panel = style([
  art,
  {
    inset: '-36px auto auto -56px',
    width: 'calc(100% + 112px)',
    height: 'calc(100% + 112px)',
    zIndex: -1,
  },
]);
export const text = style({
  '@media': { [desktop]: { selectors: { [`${designed} &`]: { opacity: 0 } } } },
});
