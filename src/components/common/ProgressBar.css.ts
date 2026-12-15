import { style } from '@vanilla-extract/css';
import { color, gradient } from '@/styles/token';

export const track = style({
  height: '6px',
  overflow: 'hidden',
  borderRadius: '3px',
  background: color.neutral[100],
});

export const fill = style({
  height: '100%',
  borderRadius: '3px',
  background: gradient.highlight.progress,
  transition: 'width 1s linear',
  '@media': {
    '(prefers-reduced-motion: reduce)': { transition: 'none' },
  },
});
