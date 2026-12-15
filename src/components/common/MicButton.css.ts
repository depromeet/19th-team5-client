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
    '&:is([data-state="on"], [data-state="speaking"])': {
      background: color.danger[500],
      color: color.neutral[0],
    },
    '&[data-size="sheet"]': { width: '56px', height: '56px' },
  },
  ':disabled': { cursor: 'not-allowed' },
});

/** 아이콘과 음성 막대를 같은 칸에 겹친다. */
export const layer = style({ gridArea: '1 / 1' });

export const wave = style({
  display: 'flex',
  visibility: 'hidden',
  selectors: {
    [`${button}[data-state="speaking"] &`]: { visibility: 'visible' },
  },
});
