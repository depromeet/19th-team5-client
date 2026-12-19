import { globalStyle, style } from '@vanilla-extract/css';
import * as highlight from '@/components/common/Highlight.css';
import { color, space, typography } from '@/styles/token';

export const dim = style({
  selectors: { 'button&': { background: `${color.neutral[900]}99` } },
});

export const position = style({
  display: 'flex',
});

export const coach = style({
  pointerEvents: 'auto',
  wordBreak: 'keep-all',
  selectors: { 'aside&': { gap: space[12] } },
  '@media': {
    '(max-height: 800px), (max-width: 640px)': {
      selectors: { 'aside&': { gap: space[8], padding: space[16] } },
    },
  },
});

export const row = style({
  ...typography.bodyS,
  color: color.neutral[500],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

// 시트가 스크롤되거나 화면이 낮을 때는 강조 대상 대신 진행 바 아래에 안내를 고정한다.
const sheetCoach = `.${coach}[data-sheet="true"]`;
const short = '(max-height: 540px)';
const compact = '(max-height: 740px), (max-width: 640px)';

globalStyle(`.${highlight.message}:has(${sheetCoach}) > svg`, {
  '@media': { [compact]: { display: 'none' } },
});
globalStyle(`.${highlight.message}:has(.${coach}) > svg`, {
  '@media': { [short]: { display: 'none' } },
});

const pinned = {
  position: 'fixed',
  insetInline: space[12],
  marginInline: 'auto',
  width: 'min(560px, 100vw - 24px)',
} as const;

globalStyle(`aside${sheetCoach}`, {
  '@media': {
    [compact]: { ...pinned, top: '88px' },
    [short]: { top: '56px' },
  },
});
globalStyle(`${sheetCoach} .${row}:last-child`, {
  '@media': { [compact]: { display: 'none' }, [short]: { display: 'flex' } },
});

globalStyle(`aside.${coach}`, {
  '@media': {
    [compact]: { padding: space[12], gap: space[4] },
    [short]: {
      ...pinned,
      top: '56px',
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      paddingBlock: space[8],
    },
  },
});
globalStyle(`.${coach} h2`, {
  '@media': {
    [compact]: { ...typography.bodyLStrong },
    [short]: { ...typography.bodyMStrong },
  },
});
globalStyle(`.${coach} p`, {
  '@media': { [compact]: { ...typography.bodyS } },
});
globalStyle(`.${coach} .${row}:first-child`, {
  '@media': { [short]: { display: 'none' } },
});
globalStyle(`.${coach} .${row}:last-child`, {
  '@media': {
    [short]: {
      gridColumn: 2,
      gridRow: '1 / 3',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: space[8],
    },
  },
});
