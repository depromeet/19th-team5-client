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

export const title = style({ textAlign: 'center' });
export const description = style({
  textAlign: 'center',
  wordBreak: 'keep-all',
  textWrap: 'balance',
  selectors: {
    [`${dialog} h2 + &`]: {
      lineHeight: '26px',
      color: color.neutral[500],
      marginTop: space[8],
    },
  },
});

globalStyle(`${dialog} button`, {
  '@media': {
    '(max-width: 420px)': { paddingInline: space[8] },
  },
});
