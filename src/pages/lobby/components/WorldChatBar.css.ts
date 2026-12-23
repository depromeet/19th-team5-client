import { globalStyle, style } from '@vanilla-extract/css';
import { color, gradient, radius, space, typography } from '@/styles/token';

const shell = style({
  background: color.neutral[800],
  color: color.neutral[0],
  border: '1px solid white',
  backdropFilter: 'blur(12px)',
  borderRadius: 18,
  boxShadow: '0 12px 32px rgb(5 13 26 / 24%)',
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
    height: 'min(358px, calc(100dvh - 150px))',
    bottom: 4,
    borderRadius: 20,
    boxShadow: '0 12px 32px rgb(0 0 0 / 18%)',
    display: 'flex',
    flexDirection: 'column',
    padding: 16,
    gap: 12,
  },
]);
export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexShrink: 0,
  color: color.neutral[300],
});
export const tabButton = style({
  ...typography.bodySStrong,
  border: 0,
  background: 'transparent',
  color: 'inherit',
  padding: '8px 12px',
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
  selectors: {
    'button&': { width: 22, height: 32, fontSize: 16, color: 'inherit' },
  },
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
  padding: space[12],
  borderRadius: radius[12],
  background: color.neutral[800],
});
globalStyle(`${pinned} ${noticeTag}`, { paddingBlock: '2px' });
export const messages = style({
  display: 'grid',
  gap: 12,
  padding: 0,
  margin: '12px 0 0',
  listStyle: 'none',
});
export const message = style({
  display: 'flex',
  gap: 8,
  alignItems: 'center',
  color: color.neutral[100],
  ...typography.bodyM,
  overflowWrap: 'anywhere',
});
globalStyle(`${message} small`, {
  ...typography.tag,
  display: 'block',
  color: color.neutral[300],
});
globalStyle(`${message} p`, { margin: '2px 0 0', lineHeight: '26px' });
export const avatar = style({
  width: 28,
  height: 28,
  borderRadius: radius.full,
  flexShrink: 0,
  background: color.neutral[100],
  objectFit: 'cover',
});
export const messageTools = style({
  display: 'flex',
  visibility: 'hidden',
  flexShrink: 0,
  marginLeft: 'auto',
  gap: 16,
  color: color.neutral[300],
  selectors: { [`${message}:hover &`]: { visibility: 'visible' } },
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
  ...typography.bodyM,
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
  background: gradient.button.primary,
});
export const full = style({
  selectors: {
    'dialog&': {
      position: 'fixed',
      inset: `${space[80]} 0 0`,
      width: 'min(100%, 1224px)',
      maxWidth: 'none',
      height: 'auto',
      maxHeight: 'none',
      margin: '0 auto',
      padding: 'clamp(12px, 3vw, 32px)',
      borderRadius: 0,
      boxShadow: '0 12px 32px rgb(0 0 0 / 18%)',
      backdropFilter: 'blur(12px)',
      background: color.neutral[900],
      color: color.neutral[0],
    },
    'dialog&::backdrop': {
      background: `linear-gradient(transparent 80px, ${color.neutral[900]}99 80px)`,
    },
  },
});

/** 전체 화면에서 가운데 1160px 열 */
export const fullInner = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[16],
  width: '100%',
  maxWidth: '1160px',
  height: '100%',
  minHeight: 0,
  marginInline: 'auto',
});
globalStyle(`${fullInner} ${messages}`, {
  gap: space[20],
  marginTop: space[16],
});
globalStyle(`${fullInner} ${message}`, {
  padding: '0 8px',
  gap: space[12],
  borderRadius: radius[8],
});
globalStyle(`${fullInner} ${message} p`, {
  marginTop: space[4],
  lineHeight: '24px',
});
globalStyle(`${fullInner} ${composer} button`, {
  background: color.primary[500],
});
globalStyle(`${fullInner} ${message}:hover`, {
  background: color.neutral[800],
});
globalStyle(`${fullInner} ${messageTools}`, {
  ...typography.captionStrong,
  paddingInline: 8,
  gap: space[24],
});
globalStyle(`${fullInner} ${messageTools} > span`, {
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[4],
});
globalStyle(`${fullInner} ${composer}`, {
  minHeight: '56px',
  padding: '12px 8px 12px 16px',
});
globalStyle(`${fullInner} ${composer}[data-locked="true"]`, {
  background: color.neutral[100],
});
globalStyle(`${fullInner} ${composer}[data-locked="true"] input::placeholder`, {
  color: color.neutral[300],
});

export const notices = style({
  display: 'grid',
  gap: space[16],
  padding: 0,
  margin: 0,
  listStyle: 'none',
});
export const noticeCard = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '6px',
  padding: space[12],
  borderRadius: radius[12],
  background: color.neutral[800],
});
export const noticeTitle = style({
  ...typography.bodyLStrong,
  color: color.neutral[0],
});
export const noticeBody = style({
  ...typography.bodyM,
  margin: 0,
  color: color.neutral[100],
});
export const noticeMeta = style({
  ...typography.caption,
  marginTop: '2px',
  color: color.neutral[300],
});
