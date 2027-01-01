import { style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

export const countDown = style({
  display: 'inline-flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[16],
});

export const circle = style({
  ...typography.display,
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: '180px',
  height: '180px',
  color: color.neutral[0],
  filter: 'drop-shadow(0 20px 28px rgba(18, 23, 28, 0.16))',
});

export const digit = style({
  position: 'absolute',
  inset: 0,
  opacity: 0,
  selectors: { '&[data-active=true]': { opacity: 1 } },
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      transition: 'opacity 150ms ease-out',
    },
  },
});

export const description = style({
  ...typography.bodyLStrong,
  margin: 0,
  color: color.neutral[0],
  whiteSpace: 'nowrap',
});
