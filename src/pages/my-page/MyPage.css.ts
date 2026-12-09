import { globalStyle, style } from '@vanilla-extract/css';
import { color } from '@/styles/token';

export const page = style({
  minHeight: '100dvh',
  backgroundColor: color.neutral[50],
  color: color.neutral[900],
});

export const layout = style({
  display: 'grid',
  gridTemplateColumns: '288px minmax(0, 1fr)',
  alignItems: 'start',
  gap: 24,
  width: 'min(1224px, calc(100% - 48px))',
  margin: '0 auto',
  padding: '32px 0 96px',
  selectors: {
    '&[data-detail=true]': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
  '@media': { '(max-width: 900px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

const surface = {
  border: `1px solid ${color.neutral[200]}`,
  borderRadius: 24,
  backgroundColor: color.neutral[0],
};

export const navigation = style({
  ...surface,
  padding: 24,
  display: 'grid',
  gap: 8,
  '@media': {
    '(max-width: 900px)': {
      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    },
  },
});

export const navLink = style({
  padding: '16px',
  color: color.neutral[600],
  borderRadius: 12,
  textDecoration: 'none',
  selectors: {
    '&[aria-current=page]': {
      color: color.neutral[900],
      backgroundColor: color.neutral[50],
      fontWeight: 700,
    },
  },
  ':hover': { backgroundColor: color.neutral[50] },
});

export const panel = style({
  ...surface,
  padding: 48,
  minWidth: 0,
  display: 'grid',
  gap: 24,
  '@media': { '(max-width: 600px)': { padding: 24 } },
});

globalStyle(`${panel} h1`, { fontSize: 32, margin: 0, lineHeight: 1.3 });
globalStyle(`${panel} h2`, { fontSize: 20, margin: 0 });
globalStyle(`${panel} p`, { margin: 0 });

export const split = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 288px',
  gap: 24,
  alignItems: 'start',
  '@media': {
    '(max-width: 1100px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
});
export const detailSplit = style([
  split,
  {
    gridTemplateColumns: 'minmax(0, 1fr) minmax(240px, 32%)',
    '@media': {
      '(max-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
  },
]);
export const aside = style({
  ...surface,
  display: 'grid',
  gap: 16,
  padding: 24,
});
export const stack = style({ display: 'grid', gap: 16 });
export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  flexWrap: 'wrap',
});
export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
});
export const muted = style({ fontSize: 14, color: color.neutral[500] });
export const card = style({
  border: surface.border,
  borderRadius: 16,
  padding: 24,
  display: 'grid',
  gap: 12,
});
export const banner = style([
  card,
  { border: 0, backgroundColor: color.primary[50] },
]);
export const notice = style({
  backgroundColor: color.neutral[50],
  padding: '12px 16px',
  borderRadius: 12,
  color: color.neutral[700],
});
export const linkCard = style([
  card,
  {
    textDecoration: 'none',
    color: 'inherit',
    ':hover': { borderColor: color.primary[300] },
  },
]);
export const select = style({
  font: 'inherit',
  color: 'inherit',
  border: surface.border,
  borderRadius: 10,
  padding: 10,
  background: color.neutral[0],
});
export const calendar = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  textAlign: 'center',
  gap: 4,
  alignItems: 'center',
});
export const day = style({
  border: 0,
  borderRadius: 8,
  background: 'transparent',
  color: 'inherit',
  height: 32,
  cursor: 'pointer',
  selectors: {
    '&[data-status=reserved]': {
      backgroundColor: color.primary[50],
      color: color.primary[600],
      fontWeight: 700,
    },
    '&[data-status=complete]': { backgroundColor: color.neutral[100] },
    '&[aria-pressed=true]': {
      boxShadow: `inset 0 0 0 1px ${color.primary[600]}`,
    },
  },
  ':hover': { backgroundColor: color.neutral[100] },
});
export const summary = style({
  cursor: 'pointer',
  fontWeight: 600,
  minHeight: 24,
});
export const error = style({ color: color.danger[600] });
export const avatar = style({ width: 120, height: 120 });
export const audio = style({ width: '100%' });
export const fields = style({
  display: 'grid',
  gap: 32,
  minWidth: 0,
  border: 0,
  padding: 0,
  margin: 0,
});
export const tags = style({ display: 'flex', flexWrap: 'wrap', gap: 8 });
export const profile = style({
  display: 'grid',
  gridTemplateColumns: '160px minmax(0, 1fr)',
  alignItems: 'start',
  gap: 32,
  overflowWrap: 'anywhere',
  '@media': { '(max-width: 600px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});
