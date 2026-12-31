import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const rejoin = style({
  ...typography.bodyM,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
  flexWrap: 'wrap',
  paddingBlock: space[16],
  paddingInline: space[24],
  borderRadius: radius[12],
  background: color.neutral[25],
  color: color.neutral[500],
  '@media': {
    '(max-width: 400px)': {
      paddingInline: space[12],
      justifyContent: 'center',
    },
  },
});

export const row = style({ position: 'relative' });

export const clock = style({
  width: '75px',
  height: '36px',
  justifyContent: 'center',
});

export const actions = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(min-content, 136px) minmax(min-content, 1fr)',
});
