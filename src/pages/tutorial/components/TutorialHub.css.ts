import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const dialog = style({
  textAlign: 'center',
  wordBreak: 'keep-all',
  '@media': {
    '(max-width: 540px)': { selectors: { 'dialog&': { padding: space[16] } } },
  },
});

export const flows = style({
  display: 'grid',
  gap: space[12],
  textAlign: 'left',
});

export const flow = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[16],
  padding: space[16],
  borderRadius: radius[16],
  background: color.neutral[25],
  selectors: {
    '&[aria-current]': {
      background: color.primary[50],
      boxShadow: `inset 0 0 0 1.5px ${color.primary[300]}`,
    },
  },
  '@media': { '(max-width: 540px)': { gap: space[8], padding: space[12] } },
});

export const avatar = style({
  selectors: { 'span&': { background: color.neutral[0] } },
});

export const detail = style({
  ...typography.bodyS,
  flex: 1,
  display: 'grid',
  gap: space[4],
  color: color.neutral[500],
});

export const title = style({
  ...typography.bodyLStrong,
  color: color.neutral[900],
  selectors: { '&[data-done=true]': { color: color.neutral[500] } },
});

export const current = style({
  selectors: { 'span&': { color: color.primary[600] } },
});
