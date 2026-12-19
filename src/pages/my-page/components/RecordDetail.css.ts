import { globalStyle, style } from '@vanilla-extract/css';
import * as result from '@/pages/received-review/ReceivedReviewPage.css';
import { color, typography } from '@/styles/token';
export const title = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  marginBottom: 8,
});
globalStyle(`${title} a`, { display: 'flex', color: 'inherit', padding: 8 });
export const content = style({
  display: 'grid',
  gap: 32,
  paddingTop: 8,
  minWidth: 0,
});
export const heading = style({
  display: 'grid',
  gap: 8,
  paddingBottom: 16,
  borderBottom: `1px solid ${color.neutral[100]}`,
  ...typography.bodyLStrong,
});
globalStyle(`${heading} p`, { margin: 0 });
export const room = style({ ...typography.bodySStrong, margin: 0 });
export const comment = style({
  display: 'grid',
  gap: 16,
  whiteSpace: 'pre-wrap',
  padding: 24,
  borderRadius: 16,
  background: color.neutral[25],
  color: color.neutral[800],
});
export const author = style({ display: 'flex', alignItems: 'center', gap: 12 });
export const item = style([
  result.question,
  {
    paddingBlock: 8,
    selectors: {
      '&[open]': {
        paddingBottom: 32,
        borderBottom: `1px solid ${color.neutral[100]}`,
      },
    },
  },
]);
export const body = style({
  paddingLeft: 24,
  '@media': { '(max-width: 560px)': { paddingLeft: 0 } },
});
export const player = style({
  marginTop: 24,
  color: color.neutral[500],
  ...typography.bodyS,
});
export const audio = style({
  position: 'absolute',
  display: 'block',
  width: 1,
  height: 1,
  clipPath: 'inset(50%)',
});
export const controls = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  marginTop: 12,
});
globalStyle(`${controls} input`, {
  flex: 1,
  minWidth: 0,
  height: 5,
  accentColor: color.primary[500],
  cursor: 'pointer',
});
globalStyle(`${controls} button`, {
  borderRadius: '50%',
  height: 32,
  width: 32,
  background: color.neutral[500],
  border: 0,
  color: color.neutral[0],
  cursor: 'pointer',
});
