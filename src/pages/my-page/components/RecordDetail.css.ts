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
