import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, typography } from '@/styles/token';

const shell = style({
  background: color.neutral[800],
  color: color.neutral[0],
  border: '1px solid white',
  borderRadius: 20,
  boxShadow: '0 12px 28px rgb(5 13 26 / 24%)',
});
export const bar = style([
  shell,
  {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    width: 360,
    maxWidth: '100%',
    height: 56,
    padding: 12,
    cursor: 'pointer',
  },
]);
export const noticeTag = style({
  selectors: {
    'span&': {
      background: color.primary[500],
      color: color.neutral[0],
      flexShrink: 0,
    },
  },
});
export const notice = style({
  ...typography.bodySStrong,
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  textAlign: 'left',
});
export const chatChip = style({
  ...typography.bodySStrong,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '8px 12px',
  borderRadius: radius.full,
  background: color.neutral[700],
  color: color.periwinkle[400],
});
export const panel = style([
  shell,
  {
    position: 'relative',
    zIndex: 3,
    width: 'min(512px, calc(100vw - 32px))',
    height: 'min(350px, calc(100dvh - 150px))',
    display: 'flex',
    flexDirection: 'column',
    padding: 16,
    gap: 12,
  },
]);
export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  flexShrink: 0,
  color: color.neutral[300],
});
export const tabButton = style({
  ...typography.bodySStrong,
  border: 0,
  background: 'transparent',
  color: 'inherit',
  padding: '9px 12px',
  borderRadius: radius.full,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  selectors: {
    '&[aria-pressed=true]': { background: 'white', color: color.neutral[900] },
  },
});
export const presence = style({
  marginLeft: 'auto',
  fontSize: 12,
  textAlign: 'right',
});
export const iconButton = style({
  display: 'grid',
  placeItems: 'center',
  width: 22,
  height: 32,
  border: 0,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
});
export const feed = style({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
});
export const pinned = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 12px',
});
export const messages = style({
  display: 'grid',
  gap: 16,
  padding: 0,
  margin: '12px 0 0',
  listStyle: 'none',
});
export const message = style({
  position: 'relative',
  display: 'flex',
  gap: 8,
  color: color.neutral[100],
  fontSize: 16,
});
globalStyle(`${message} small`, { fontSize: 12, color: color.neutral[300] });
globalStyle(`${message} p`, { margin: '4px 0 0', lineHeight: 1.4 });
export const avatar = style({
  width: 28,
  height: 28,
  borderRadius: radius.full,
  background: 'white',
  objectFit: 'cover',
});
export const messageTools = style({
  display: 'none',
  gap: 16,
  position: 'absolute',
  right: 8,
  top: 0,
  color: color.neutral[300],
  selectors: { [`${message}:hover &`]: { display: 'flex' } },
});
export const empty = style({ textAlign: 'center', color: color.neutral[300] });
export const composer = style({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexShrink: 0,
  padding: '6px 8px 6px 16px',
  background: 'white',
  borderRadius: 12,
});
globalStyle(`${composer} input`, {
  flex: 1,
  minWidth: 0,
  border: 0,
  background: 'transparent',
  font: 'inherit',
});
globalStyle(`${composer} input::placeholder`, { color: color.neutral[500] });
globalStyle(`${composer} button`, {
  display: 'grid',
  placeItems: 'center',
  width: 32,
  height: 32,
  border: 0,
  borderRadius: 8,
  color: 'white',
  background: 'linear-gradient(120deg,#6a56e6,#6f8aea)',
});
export const full = style({
  selectors: {
    'dialog&': {
      width: 'min(960px,96vw)',
      height: 'min(84dvh,880px)',
      padding: 20,
      gap: 12,
      background: color.neutral[800],
      color: 'white',
    },
  },
});
