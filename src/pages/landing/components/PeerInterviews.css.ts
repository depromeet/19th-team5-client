import { globalStyle, style } from '@vanilla-extract/css';
import { color, gradient, radius, space, typography } from '@/styles/token';
import {
  container,
  mobile,
  sectionTop,
  tablet,
  threeColumns,
} from '../HomePage.css';

export const intro = style([
  container,
  {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 15fr) minmax(0, 14fr)',
    alignItems: 'center',
    gap: space[64],
    paddingBlock: `${space[8]} ${space[32]}`,
    '@media': {
      [tablet]: { gap: space[24] },
      [mobile]: { gridTemplateColumns: '1fr', paddingBlockStart: sectionTop },
    },
  },
]);
export const roles = style({
  background: gradient.background.lavenderMist,
  paddingBlock: `${space[64]} 60px`,
  '@media': {
    '(min-width: 641px)': {
      selectors: {
        '&:has([role="tab"]:last-child[aria-selected="true"])': {
          paddingBlockEnd: space[64],
        },
      },
    },
    [mobile]: { paddingBlock: space[32] },
  },
});
globalStyle(`${roles} [role="tab"]`, { minWidth: '100px' });
export const benefits = style([
  threeColumns,
  {
    gap: space[24],
    marginTop: space[12],
    '@media': { [tablet]: { gap: space[12] } },
  },
]);
export const benefit = style({
  padding: space[24],
  background: color.neutral[0],
  borderRadius: radius[16],
  '@media': { [tablet]: { padding: space[16] } },
});
export const number = style({
  ...typography.bodyLStrong,
  color: color.primary[500],
});
export const title = style({
  ...typography.bodyLStrong,
  marginBlock: space[8],
});
export const description = style({
  ...typography.bodyS,
  lineHeight: '22px',
  color: color.neutral[500],
  whiteSpace: 'pre-line',
  '@media': {
    [tablet]: { whiteSpace: 'normal' },
    [mobile]: { whiteSpace: 'pre-line' },
  },
});
