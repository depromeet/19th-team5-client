import { globalStyle, style } from '@vanilla-extract/css';
import * as result from '@/pages/received-review/ReceivedReviewPage.css';
import { color, typography } from '@/styles/token';
import * as page from '../MyPage.css';

globalStyle(`${page.detailSplit} ${page.panel}`, { gap: 32 });
globalStyle(`${page.detailSplit} [role=tablist]`, {
  gap: 12,
  paddingBottom: 1,
});
export const title = style({
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
});
globalStyle(`${title} a`, { display: 'flex', color: 'inherit', padding: 12 });
export const content = style({
  display: 'grid',
  gap: 32,
  color: color.neutral[900],
  minWidth: 0,
});
globalStyle(`${content} > section:first-child`, { gap: 24 });
globalStyle(`${content} ${result.keywordCaption}`, { marginTop: 12 });
globalStyle(`${content} ${result.keyword} + ${result.keyword}::before`, {
  top: -6,
  height: 'calc(100% + 12px)',
  background: color.neutral[100],
});
export const comments = style([page.stack, { gap: 12, marginBottom: 16 }]);
export const heading = style({
  display: 'grid',
  gap: 4,
  paddingBottom: 16,
  borderBottom: `1px solid ${color.neutral[100]}`,
  ...typography.bodyLStrong,
});
globalStyle(`${heading} p`, { margin: 0 });
globalStyle(`${heading} strong`, typography.bodyLStrong);
export const room = style({ ...typography.bodySStrong, margin: 0 });
export const comment = style({
  display: 'grid',
  gap: 12,
  whiteSpace: 'pre-wrap',
  padding: '16px 24px',
  lineHeight: '26px',
  borderRadius: 12,
  background: color.neutral[25],
  color: color.neutral[800],
});
export const author = style({ display: 'flex', alignItems: 'center', gap: 12 });
globalStyle(`${author} strong`, typography.bodyMStrong);
export const avatar = style({ width: 40, height: 40 });
globalStyle(`${content} ${result.group}[open]`, {
  borderColor: color.neutral[400],
});
globalStyle(`${content} ${result.questionSummary}`, {
  ...typography.bodyLStrong,
  alignItems: 'center',
  '@media': { '(max-width: 600px)': typography.bodyMStrong },
});
export const item = style([
  result.question,
  {
    marginTop: 24,
    selectors: {
      '&[open]': {
        paddingBottom: 16,
        borderBottom: `1px solid ${color.neutral[100]}`,
      },
    },
  },
]);
export const body = style({
  paddingLeft: 24,
  color: color.neutral[800],
  '@media': { '(max-width: 560px)': { paddingLeft: 0 } },
});
export const player = style({
  marginTop: 20,
  paddingTop: 4,
  color: color.neutral[500],
  ...typography.bodyS,
});
globalStyle(`${player} strong`, typography.bodyMStrong);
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
  marginTop: 4,
  padding: '8px 4px',
  '@media': {
    '(max-width: 440px)': { gap: 6, paddingInline: 0, flexWrap: 'wrap' },
  },
});
globalStyle(`${controls} input`, {
  flex: 1,
  minWidth: 24,
  width: 0,
  margin: 0,
  height: 24,
  appearance: 'none',
  '@media': { '(forced-colors: active)': { appearance: 'auto' } },
  background: `linear-gradient(to right, ${color.primary[500]} var(--played), ${color.neutral[100]} var(--played)) center / 100% 5px no-repeat`,
  cursor: 'pointer',
});
globalStyle(`${controls} input::-webkit-slider-thumb`, {
  appearance: 'none',
  '@media': { '(forced-colors: active)': { appearance: 'auto' } },
  width: 12,
  height: 12,
  borderRadius: '50%',
  background: 'transparent',
});
globalStyle(
  `${controls} input:is(:hover, :focus-visible)::-webkit-slider-thumb`,
  { background: color.primary[500] },
);
globalStyle(`${controls} button`, {
  flexShrink: 0,
  padding: 0,
  display: 'grid',
  placeItems: 'center',
  borderRadius: '50%',
  height: 32,
  width: 32,
  background: color.neutral[500],
  border: 0,
  color: color.neutral[0],
  cursor: 'pointer',
});
