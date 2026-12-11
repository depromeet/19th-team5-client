import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { hudShadow } from './Hud.css';

const compact = '(max-width: 1360px)';

export const status = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[12],
  margin: 0,
  paddingBlock: space[8],
  paddingInline: `${space[24]} ${space[8]}`,
  border: `1px solid ${color.primary[200]}`,
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: `${hudShadow}, 0 0 20px ${color.primary[500]}26`,
  whiteSpace: 'nowrap',
  '@media': {
    [compact]: { gap: space[8], paddingLeft: space[16] },
  },
});

export const statusTitle = style({
  ...typography.bodyLStrong,
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[8],
  color: color.neutral[900],
  '@media': {
    [compact]: { ...typography.bodyMStrong },
  },
});

export const infoIcon = style({
  ...typography.tag,
  display: 'grid',
  placeItems: 'center',
  width: space[16],
  height: space[16],
  border: '1px solid currentColor',
  borderRadius: radius.full,
  color: color.neutral[600],
});

export const timer = style({
  selectors: {
    'div&': {
      ...typography.bodyLStrong,
      padding: `${space[12]} ${space[16]}`,
      background: `linear-gradient(90deg, ${color.primary[700]}, ${color.primary[500]})`,
    },
  },
  '@media': {
    [compact]: {
      selectors: { 'div&': { ...typography.bodyMStrong } },
    },
  },
});
