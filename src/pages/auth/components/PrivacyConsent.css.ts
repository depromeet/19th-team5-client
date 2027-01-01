import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { card } from '../AuthLayout.css';

export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  marginBottom: space[24],
});
export const consent = style({
  ...typography.bodyM,
  lineHeight: '26px',
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  color: color.neutral[700],
  cursor: 'pointer',
  wordBreak: 'keep-all',
});
export const details = style({
  ...typography.bodySStrong,
  flexShrink: 0,
  color: color.neutral[500],
  background: 'transparent',
  border: 0,
  padding: 0,
  cursor: 'pointer',
  ':hover': { textDecoration: 'underline' },
});
export const dialog = style({
  selectors: {
    'dialog&': {
      top: space[80],
      gap: space[20],
      padding: space[40],
      maxWidth: 'calc(100% - 32px)',
      maxHeight: 'calc(100dvh - 112px)',
      '@media': { '(max-width:640px)': { padding: space[24] } },
    },
    'dialog&::backdrop': { background: 'transparent' },
  },
});
globalStyle(`${card}:has(${dialog}[open])`, { visibility: 'hidden' });
globalStyle(`dialog${dialog}[open]`, { visibility: 'visible' });
export const brand = style({ ...typography.h3, color: color.neutral[900] });
export const heading = style({ selectors: { 'h2&': { margin: 0 } } });
export const content = style({
  ...typography.bodyS,
  lineHeight: '22px',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  overflowY: 'auto',
  height: 330,
  minHeight: 100,
  padding: '20px 28px 20px 20px',
  borderRadius: radius[12],
  color: color.neutral[500],
  background: color.neutral[25],
  scrollbarWidth: 'thin',
  scrollbarColor: `${color.neutral[300]} transparent`,
});

globalStyle(`${content} :where(p)`, { margin: 0 });
globalStyle(`${content} :is(strong, th)`, {
  ...typography.bodySStrong,
  color: color.neutral[900],
});
globalStyle(`${content} > * + *`, { marginTop: space[20] });
globalStyle(`${content} table`, {
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left',
});
globalStyle(`${content} :is(th, td)`, {
  padding: space[4],
  borderBottom: `1px solid ${color.neutral[200]}`,
  wordBreak: 'keep-all',
});
