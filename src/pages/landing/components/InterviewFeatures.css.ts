import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  container,
  description,
  mobile,
  softBackground,
} from '../HomePage.css';

export const feature = style([
  softBackground,
  {
    paddingBlock: space[80],
    '@media': { [mobile]: { paddingBlock: space[48] } },
  },
]);
export const featureGrid = style([
  container,
  {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 600fr) minmax(0, 560fr)',
    gap: 'clamp(24px, 5vw, 64px)',
    alignItems: 'center',
    '@media': { [mobile]: { gridTemplateColumns: '1fr' } },
  },
]);
export const indexLabel = style({
  ...typography.bodyLStrong,
  color: color.primary[500],
  marginBottom: space[16],
});
export const featureDescription = style([
  description,
  { whiteSpace: 'pre-line' },
]);
export const controls = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  marginTop: space[32],
});
export const arrow = style({
  width: space[48],
  height: space[48],
  borderRadius: radius.full,
  border: `1px solid ${color.neutral[200]}`,
  display: 'grid',
  placeItems: 'center',
  background: color.neutral[0],
  color: color.neutral[800],
  cursor: 'pointer',
  ':hover': { borderColor: color.primary[500], color: color.primary[600] },
});
export const dots = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  marginLeft: space[8],
});
export const dot = style({
  width: '6px',
  height: '6px',
  borderRadius: radius.full,
  background: color.neutral[200],
  selectors: {
    '&[data-active="true"]': {
      width: space[20],
      background: color.primary[500],
    },
  },
});
