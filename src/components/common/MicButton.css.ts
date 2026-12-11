import { style } from '@vanilla-extract/css';
import { color, radius, space } from '@/styles/token';

export const button = style({
  display: 'inline-grid',
  placeItems: 'center',
  flexShrink: 0,
  width: space[48],
  height: space[48],
  padding: 0,
  border: 0,
  borderRadius: radius[12],
  background: color.neutral[100],
  color: color.neutral[500],
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed=true]': {
      background: color.danger[500],
      color: color.neutral[0],
    },
    '&[data-size="sheet"]': { width: '56px', height: '56px' },
  },
  ':disabled': { cursor: 'not-allowed' },
});

export const liveIcon = style({ display: 'grid', placeItems: 'center' });
export const wave = style({
  gridArea: '1 / 1',
  display: 'flex',
  visibility: 'hidden',
  selectors: {
    [`${liveIcon}[data-speaking=true] &`]: { visibility: 'visible' },
  },
});
export const microphone = style({ gridArea: '1 / 1' });
