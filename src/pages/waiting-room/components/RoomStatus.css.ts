import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { hudShadow } from './Hud.css';

const compact = '(max-width: 1360px)';

export const status = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[12],
  margin: 0,
  paddingBlock: `calc(${space[12]} - 2px)`,
  paddingInline: `calc(${space[24]} - 2px) calc(${space[12]} - 2px)`,
  border: '2px solid transparent',
  borderRadius: radius.full,
  background: `linear-gradient(${color.neutral[0]}, ${color.neutral[0]}) padding-box,
    radial-gradient(ellipse at 25% 0%, ${color.primary[400]}, ${color.periwinkle[400]} 15%, ${color.sky[300]} 30%, ${color.primary[200]} 45%) border-box`,
  boxShadow: `${hudShadow}, -8px -4px 16px ${color.primary[500]}26`,
  whiteSpace: 'nowrap',
  '@media': {
    [compact]: { gap: space[8], paddingLeft: space[16] },
  },
});

export const statusTitle = style({
  ...typography.title,
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[4],
  color: color.neutral[900],
  '@media': {
    [compact]: { ...typography.bodyMStrong },
  },
});

export const infoIcon = style({
  flexShrink: 0,
  color: color.neutral[500],
});

export const timer = style({
  selectors: {
    'div&': {
      ...typography.title,
      padding: `${space[8]} ${space[12]}`,
      background: `linear-gradient(90deg, ${color.primary[700]}, ${color.primary[500]})`,
    },
  },
  '@media': {
    [compact]: {
      selectors: { 'div&': { ...typography.bodyMStrong } },
    },
  },
});
