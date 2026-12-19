import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

const narrow = '(max-width: 640px), (max-height: 540px)';
const compact = `${narrow}, (max-width: 1280px) and (max-height: 780px)`;

export const bar = style({
  position: 'fixed',
  zIndex: 101,
  top: space[32],
  right: space[32],
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  padding: space[16],
  borderRadius: radius[16],
  color: color.neutral[0],
  background: color.neutral[900],
  whiteSpace: 'nowrap',
  '@media': {
    '(max-width: 1600px)': {
      top: space[16],
      right: space[16],
      padding: space[12],
    },
    [narrow]: {
      left: space[12],
      right: space[12],
      top: space[12],
      gap: space[8],
      justifyContent: 'space-between',
    },
    '(max-height: 540px)': { top: space[8], paddingBlock: space[4] },
  },
});

export const avatar = style({
  selectors: {
    'span&': {
      width: space[40],
      height: space[40],
      background: color.neutral[0],
    },
  },
  '@media': { [compact]: { display: 'none' } },
});

export const role = style({
  ...typography.title,
  margin: 0,
  '@media': { [compact]: { ...typography.bodySStrong } },
});

export const steps = style({
  ...typography.bodyM,
  display: 'flex',
  gap: space[12],
  margin: 0,
  marginLeft: space[8],
  paddingLeft: space[20],
  borderLeft: `1px solid ${color.neutral[700]}`,
  listStyle: 'none',
  color: color.neutral[300],
  '@media': {
    [compact]: { ...typography.bodySStrong, padding: 0, margin: 0, border: 0 },
  },
});

export const step = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[4],
  selectors: { '&[aria-current]': { color: color.primary[400] } },
  '@media': {
    [compact]: { selectors: { '&:not([aria-current])': { display: 'none' } } },
  },
});
