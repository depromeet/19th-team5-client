import { keyframes, style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

export const target = style({ display: 'contents' });

const enter = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const exit = keyframes({ from: { opacity: 1 }, to: { opacity: 0 } });

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  overflow: 'hidden',
  pointerEvents: 'none',
  animation: `${enter} 200ms ease-out both`,
  selectors: {
    '&[data-open="false"]': { animationName: exit },
  },
  '@media': {
    '(prefers-reduced-motion: reduce)': { animation: 'none' },
  },
});

export const dim = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  padding: 0,
  border: 0,
  background: `${color.neutral[900]}BF`,
  pointerEvents: 'auto',
  selectors: { '&:enabled': { cursor: 'pointer' } },
});

export const message = style({
  ...typography.bodySStrong,
  position: 'absolute',
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  paddingBlock: space[8],
  selectors: {
    '&[data-above="true"]': { flexDirection: 'column-reverse' },
  },
});

export const arrow = style({
  position: 'relative',
  transform: 'translateX(-50%)',
});

export const text = style({
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});
