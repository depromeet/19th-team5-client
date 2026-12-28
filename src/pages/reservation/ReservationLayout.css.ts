import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

const narrow = '(max-width: 800px)';
export const page = style({
  minHeight: '100dvh',
  background: color.neutral[50],
  color: color.neutral[900],
});
export const main = style({
  maxWidth: '1224px',
  width: `calc(100% - 2 * ${space[24]})`,
  marginInline: 'auto',
  paddingBlock: `${space[48]} ${space[80]}`,
  display: 'grid',
  gap: space[32],
  '@media': {
    [narrow]: {
      width: `calc(100% - 2 * ${space[16]})`,
      paddingBlock: space[32],
      gap: space[24],
    },
  },
});
export const heading = style({
  ...typography.h1,
  margin: 0,
  wordBreak: 'keep-all',
  '@media': { [narrow]: { ...typography.h2 } },
});
export const subtitle = style({
  ...typography.bodyL,
  margin: `${space[8]} 0 0`,
  color: color.neutral[600],
});
export const muted = style({
  ...typography.bodyS,
  margin: 0,
  color: color.neutral[600],
});
export const panel = style({
  padding: space[32],
  background: color.neutral[0],
  borderRadius: radius[16],
  display: 'grid',
  gap: space[24],
  minWidth: 0,
  '@media': { [narrow]: { padding: space[16] } },
});
export const bordered = style([
  panel,
  { border: `1px solid ${color.neutral[200]}`, alignContent: 'start' },
]);
export const stack = style({ display: 'grid', gap: space[16] });
export const form = style([bordered, { gap: space[32] }]);
export const facts = style({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  gap: space[12],
  margin: 0,
  ...typography.bodyM,
  color: color.neutral[600],
});
export const dialog = style({
  maxWidth: `calc(100% - 2 * ${space[16]})`,
  textAlign: 'center',
});
export const receiptFacts = style([
  facts,
  {
    background: color.neutral[25],
    padding: 16,
    borderRadius: 12,
    textAlign: 'left',
  },
]);
globalStyle(`${receiptFacts} dd`, {
  margin: 0,
  textAlign: 'right',
  fontWeight: 700,
});
export const bookingFooter = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: 'minmax(0,1fr)',
});
