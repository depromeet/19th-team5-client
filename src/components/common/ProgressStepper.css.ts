import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { color } from '@/styles/token';

export const root = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
});

export const step = recipe({
  base: {
    flexShrink: 0,
    height: '8px',
    borderRadius: '4px',
  },
  variants: {
    current: {
      true: { width: '20px', background: color.primary[500] },
      false: { width: '8px', background: color.neutral[200] },
    },
  },
  defaultVariants: { current: false },
});
