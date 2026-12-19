import { keyframes, style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

const fade = keyframes({
  from: { opacity: 0 },
  '15%, 85%': { opacity: 1 },
  to: { opacity: 0 },
});

export const transition = style({
  height: '100dvh',
  display: 'grid',
  placeContent: 'center',
  padding: space[24],
  background: color.neutral[900],
  color: color.neutral[0],
});

export const content = style({
  ...typography.h2,
  display: 'grid',
  justifyItems: 'center',
  gap: space[16],
  textAlign: 'center',
  wordBreak: 'keep-all',
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${fade} 1500ms ease-in-out`,
    },
  },
});
