import { style } from '@vanilla-extract/css';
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
