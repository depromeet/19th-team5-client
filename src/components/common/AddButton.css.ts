import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  width: '100%',
  selectors: {
    '&[data-variant="circle"]': { alignItems: 'center', textAlign: 'center' },
  },
});

export const circleButton = style({
  ...typography.caption,
  display: 'inline-flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[8],
  padding: 0,
  border: 0,
  borderRadius: radius[8],
  background: 'transparent',
  color: color.neutral[500],
  cursor: 'pointer',
  ':disabled': { color: color.neutral[300], cursor: 'not-allowed' },
  selectors: { [`${root}[data-limited] &`]: { color: color.danger[500] } },
});

export const circle = style({
  display: 'grid',
  placeItems: 'center',
  width: '44px',
  height: '44px',
  borderRadius: radius.full,
  background: color.neutral[100],
  color: color.neutral[900],
  selectors: {
    [`${circleButton}:disabled &`]: {
      background: color.neutral[25],
      color: color.neutral[300],
    },
    [`${root}[data-limited] &`]: {
      background: color.danger[100],
      color: color.danger[500],
    },
  },
});

export const boxButton = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  width: '100%',
  margin: 0,
  padding: space[16],
  border: `1px dashed ${color.neutral[300]}`,
  borderRadius: radius[12],
  background: 'transparent',
  color: color.neutral[600],
  textAlign: 'start',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  selectors: {
    [`${root}[data-limited] &`]: {
      borderColor: color.danger[500],
      color: color.danger[500],
      cursor: 'not-allowed',
    },
  },
});

export const description = style({
  ...typography.caption,
  margin: 0,
  color: color.danger[500],
});
