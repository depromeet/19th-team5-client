import { globalStyle, style } from '@vanilla-extract/css';
import * as nav from '@/components/common/GNB.css';
import { color, gradient, typography } from '@/styles/token';

export const page = style({
  minHeight: '100dvh',
  background: `linear-gradient(to bottom right, ${color.sky[200]}BF, ${color.neutral[0]} 56%, ${color.primary[50]})`,
  ...typography.bodyM,
  color: color.neutral[900],
});

export const header = style({});
globalStyle(`${header} ${nav.logo}`, {
  ...typography.h2,
  textTransform: 'lowercase',
  letterSpacing: '-2px',
  color: color.primary[700],
});
globalStyle(`${header} ${nav.filledButton}`, {
  background: gradient.button.primary,
});
globalStyle(`${header} ${nav.ticket}`, {
  background: color.neutral[25],
  color: color.primary[800],
  justifyContent: 'center',
});
globalStyle(`${header} ${nav.ticketCount}`, { color: color.primary[500] });
globalStyle(`${header} ${nav.ticketIcon}`, { display: 'none' });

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
  border: `1px solid ${color.neutral[100]}`,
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
  ...typography.bodyMStrong,
  color: color.neutral[600],
  borderRadius: 12,
  textDecoration: 'none',
  selectors: {
    '&[aria-current=page]': {
      color: color.neutral[900],
      backgroundColor: color.neutral[25],
      fontWeight: 700,
    },
  },
  ':hover': { backgroundColor: color.neutral[25] },
});

export const panel = style({
  ...surface,
  padding: 48,
  overflowWrap: 'anywhere',
  minWidth: 0,
  display: 'grid',
  gap: 24,
  '@media': { '(max-width: 600px)': { padding: 24 } },
});

globalStyle(`${layout} a`, { textDecoration: 'none' });
globalStyle(`${panel} > a`, {
  color: color.neutral[600],
  ...typography.bodySStrong,
  justifySelf: 'start',
});
globalStyle(`${panel} h1`, { ...typography.h2, margin: 0 });
globalStyle(`${panel} h2`, { ...typography.title, margin: 0 });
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
    gridTemplateColumns: 'minmax(0, 808fr) minmax(260px, 392fr)',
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
export const muted = style({ ...typography.bodyS, color: color.neutral[500] });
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
  backgroundColor: color.neutral[25],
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
export const reserved = style({ color: color.primary[500] });
export const booking = style([
  card,
  {
    padding: 20,
    selectors: {
      '&[data-next=true]': {
        background: gradient.surface.deepInk,
        color: color.neutral[0],
        border: 0,
      },
    },
  },
]);
globalStyle(`${booking} strong`, { ...typography.title });
globalStyle(`${booking} p`, {
  ...typography.bodyS,
  opacity: 0.8,
  marginTop: 6,
});
export const bookingNotice = style([
  notice,
  {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    ...typography.bodyS,
    selectors: {
      '&[data-locked=true]': {
        background: color.danger[50],
        color: color.danger[500],
      },
      [`${booking}[data-next=true] &`]: {
        background: `${color.neutral[0]}1F`,
        color: color.neutral[0],
      },
    },
  },
]);
globalStyle(`${bookingNotice} svg`, { flexShrink: 0 });

export const day = style({
  border: 0,
  borderRadius: 8,
  background: 'transparent',
  color: 'inherit',
  height: 32,
  cursor: 'pointer',
  selectors: {
    '&[aria-current=date]': { fontWeight: 700, color: color.neutral[900] },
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
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  listStyle: 'none',
  selectors: { '&::-webkit-details-marker': { display: 'none' } },
});
export const error = style({ color: color.danger[600] });
export const avatar = style({ width: 120, height: 120 });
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

export const portrait = style({
  width: 160,
  height: 188,
  objectFit: 'contain',
  objectPosition: 'bottom',
  background: color.neutral[25],
  borderRadius: 20,
});
globalStyle(`${profile} h2`, { ...typography.h1 });
export const facts = style({
  display: 'grid',
  gap: 12,
  paddingTop: 16,
  borderTop: `1px solid ${color.neutral[100]}`,
  ...typography.bodyM,
  color: color.neutral[500],
});
globalStyle(`${facts} strong`, { color: color.neutral[800] });

export const keyword = style({
  padding: '12px 16px',
  borderRadius: 32,
  ...typography.bodySStrong,
  background: color.neutral[25],
  selectors: {
    '&:nth-child(-n+3)': {
      background: color.primary[500],
      color: color.neutral[0],
    },
    '&:nth-child(4)': {
      background: color.primary[50],
      color: color.primary[600],
    },
  },
});

globalStyle(`${summary} svg`, { flexShrink: 0 });
globalStyle(`details[open] > ${summary} svg`, { transform: 'rotate(180deg)' });
export const question = style([
  card,
  {
    padding: '20px 24px',
    selectors: { '&[open]': { borderColor: color.primary[300] } },
  },
]);
export const answer = style({
  display: 'grid',
  gap: 12,
  paddingTop: 16,
  whiteSpace: 'pre-wrap',
});
export const empty = style([
  notice,
  {
    display: 'grid',
    justifyItems: 'center',
    textAlign: 'center',
    gap: 16,
    padding: '48px 16px',
    color: color.neutral[500],
  },
]);
export const record = style([
  linkCard,
  {
    border: 0,
    borderRadius: 0,
    borderBottom: `1px solid ${color.neutral[100]}`,
    padding: '24px 12px',
    gridTemplateColumns: 'auto minmax(0,1fr) auto',
    alignItems: 'center',
    gap: 24,
    '@media': { '(max-width:600px)': { gap: 8, padding: 12 } },
  },
]);
export const group = style({ display: 'grid', gap: 0 });
globalStyle(`${group} > p`, {
  paddingBlock: 16,
  borderBottom: `1px solid ${color.neutral[200]}`,
});
globalStyle(`${record} time`, {
  ...typography.h3,
  minWidth: 96,
  '@media': { '(max-width:600px)': { minWidth: 0, ...typography.bodyMStrong } },
});
globalStyle(`${record} > div`, { gap: 6 });
globalStyle(`${detailSplit} h1`, {
  ...typography.h1,
  '@media': { '(max-width:700px)': { ...typography.h3 } },
});
globalStyle(`${detailSplit} aside`, {
  ...typography.bodyS,
  gap: 20,
  color: color.neutral[500],
});
globalStyle(`${detailSplit} aside strong, ${detailSplit} aside h2`, {
  color: color.neutral[900],
});
