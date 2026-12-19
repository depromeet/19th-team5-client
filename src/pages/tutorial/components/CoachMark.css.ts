import { globalStyle, style } from '@vanilla-extract/css';
import * as highlight from '@/components/common/Highlight.css';
import { color, space, typography } from '@/styles/token';

// 안내가 떠 있어도 강조된 실습 버튼과 연습 중단을 직접 조작할 수 있다.
const shade = `${color.neutral[900]}99`;
export const dim = style({
  selectors: { 'button&': { background: shade, pointerEvents: 'none' } },
});
export const timerDim = style([
  dim,
  {
    selectors: {
      'button&': { background: `linear-gradient(${shade} 55%, transparent)` },
    },
  },
]);
export const position = style({ display: 'flex' });

const compact = '(max-height: 840px), (max-width: 960px)';
const short = '(max-height: 740px), (max-width: 767px)';
export const coach = style({
  position: 'relative',
  wordBreak: 'keep-all',
  selectors: {
    'aside&': { gap: space[12] },
    'aside&[data-placement=questions]': { marginLeft: '260px' },
  },
  '@media': {
    [compact]: {
      selectors: { 'aside&': { gap: space[8], padding: space[16] } },
    },
    [short]: { selectors: { 'aside&': { gap: space[4], padding: space[12] } } },
  },
});

export const row = style({
  ...typography.bodyS,
  color: color.neutral[500],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});
export const progress = style({
  '@media': {
    [short]: { position: 'absolute', top: space[20], right: space[64] },
  },
});
globalStyle(`.${coach} h2`, {
  textWrap: 'balance',
  '@media': {
    [compact]: { ...typography.title },
    [short]: { ...typography.bodyLStrong },
  },
});
globalStyle(`.${coach} p`, {
  '@media': { [compact]: { ...typography.bodyS } },
});

const message = `.${highlight.message}:has(.${coach})`;
globalStyle(message, { paddingBlock: space[4] });
globalStyle(`${message} > svg`, {
  height: '10px',
  background: color.neutral[0],
  clipPath: 'polygon(0 100%, 50% 0, 100% 100%)',
});
globalStyle(`${message}[data-above=true] > svg`, { rotate: '180deg' });

// 화면이 낮으면 진행 바와 시트 사이의 여백에 맞춰 코치카드를 고정한다.
const sheet = `.${coach}:is([data-placement=sheet],[data-placement=questions])`;
const pinned = '(max-height: 740px) and (min-width: 768px)';
const narrow = '(max-width: 767px)';
globalStyle(`aside${sheet}`, {
  '@media': {
    [pinned]: {
      position: 'fixed',
      left: space[16],
      top: space[12],
      width: 'min(540px, 46vw)',
      marginLeft: 0,
    },
    [narrow]: { marginLeft: 0 },
  },
});
globalStyle(`.${highlight.message}:has(${sheet}) > svg`, {
  '@media': { [short]: { display: 'none' } },
});
globalStyle(`.${highlight.message}:has(${sheet})`, {
  '@media': { [narrow]: { top: '80px', bottom: 'auto !important' } },
});
globalStyle(`.${highlight.message}:has(${sheet}) .${position}`, {
  '@media': { [narrow]: { marginInline: '12px !important' } },
});
