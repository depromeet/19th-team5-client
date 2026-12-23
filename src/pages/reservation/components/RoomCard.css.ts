import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const card = style({
  display: 'grid',
  gridTemplateRows: 'auto 1fr auto auto',
  gap: space[16],
  padding: space[24],
  borderRadius: radius[16],
  background: color.neutral[50],
});

export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[8],
});

export const schedule = style({
  display: 'flex',
  alignItems: 'baseline',
  flexWrap: 'wrap',
  columnGap: space[8],
});

export const time = style({
  ...typography.h2,
  fontVariantNumeric: 'tabular-nums',
});

export const date = style({ ...typography.tag, color: color.neutral[600] });

export const details = style({
  display: 'grid',
  alignContent: 'start',
  gap: space[8],
});

export const title = style({
  ...typography.h3,
  margin: 0,
  wordBreak: 'keep-all',
});

export const meta = style({
  ...typography.bodyS,
  margin: 0,
  color: color.neutral[600],
});

export const seats = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  columnGap: space[16],
  rowGap: space[4],
  minHeight: space[24],
  color: color.neutral[700],
});

export const seatGroup = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[4],
});

export const availableSeat = style({ color: color.neutral[500] });

export const filter = style({
  ...typography.bodySStrong,
  padding: '8px 14px',
  border: 0,
  borderRadius: radius.full,
  background: color.neutral[25],
  color: color.neutral[900],
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed=true]': { background: color.neutral[900], color: 'white' },
  },
});
export const lobbyGrid = style({
  height: 'min(626px, 100dvh - 240px)',
  minHeight: 210,
  boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
  overflow: 'auto',
  scrollPaddingBlock: '44px 114px',
  scrollbarGutter: 'stable',
  '@media': {
    '(max-width:760px)': { background: 'white', scrollPaddingTop: 0 },
  },
  background: `linear-gradient(${color.neutral[100]} 44px, white 44px)`,
  selectors: {
    '&[data-more]:not(:has(:focus-visible))::after': {
      content: '""',
      display: 'block',
      position: 'sticky',
      bottom: 0,
      height: 114,
      marginTop: -114,
      pointerEvents: 'none',
      background: 'linear-gradient(transparent, white)',
      borderRadius: '0 0 16px 16px',
    },
    '&::-webkit-scrollbar': { width: 16 },
    '&::-webkit-scrollbar-track': {
      marginBlock: '52px 8px',
      background: color.neutral[50],
      borderInline: 'solid transparent',
      borderInlineWidth: '4px 6px',
      backgroundClip: 'padding-box',
      borderRadius: 8,
    },
    '&::-webkit-scrollbar-thumb': {
      background: color.neutral[300],
      borderInline: 'solid transparent',
      borderInlineWidth: '4px 6px',
      backgroundClip: 'padding-box',
      borderRadius: 8,
    },
  },
  overscrollBehavior: 'contain',
  borderRadius: radius[16],
});
export const rooms = style({
  ...typography.bodyM,
  borderSpacing: 0,
  width: '100%',
  tableLayout: 'fixed',
  textAlign: 'left',
});
globalStyle(`${rooms} :is(th, td)`, {
  textAlign: 'left',
  padding: '0 8px',
  overflowWrap: 'anywhere',
});
globalStyle(`${rooms} thead th`, {
  ...typography.bodySStrong,
  color: color.neutral[500],
  position: 'sticky',
  top: 0,
  zIndex: 1,
  height: 44,
  background: color.neutral[100],
});
globalStyle(`${rooms} tr > :first-child`, {
  width: '18.62%',
  paddingLeft: 'clamp(12px, 2vw, 32px)',
});
globalStyle(`${rooms} tr > :nth-child(3)`, { width: '18.44%' });
globalStyle(`${rooms} tr > :last-child`, {
  width: 184,
  textAlign: 'center',
  paddingRight: 32,
});
globalStyle(`${rooms} tbody :is(th, td)`, {
  height: 85,
  borderTop: `1px solid ${color.neutral[100]}`,
});
globalStyle(`${rooms} time`, { ...typography.h3 });
globalStyle(`${rooms} tbody th`, { ...typography.title });
globalStyle(`${rooms} td > :is(button, a)`, {
  width: '100%',
  textDecoration: 'none',
});
globalStyle(`${rooms} td > button:enabled`, { background: color.primary[500] });
globalStyle(`${rooms} tr`, {
  '@media': {
    '(max-width: 760px)': {
      display: 'grid',
      gridTemplateColumns: 'minmax(0,1fr) auto',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderBottom: `1px solid ${color.neutral[100]}`,
    },
  },
});
globalStyle(`${rooms} thead`, {
  '@media': { '(max-width: 760px)': { display: 'none' } },
});
globalStyle(`${rooms} tbody tr > :is(td,th):nth-child(n)`, {
  '@media': {
    '(max-width: 760px)': {
      width: 'auto',
      height: 'auto',
      padding: 0,
      border: 0,
    },
  },
});
globalStyle(`${rooms} tbody tr > th`, {
  '@media': {
    '(max-width: 760px)': { ...typography.bodyMStrong, gridArea: '2 / 1' },
  },
});
export const accent = style({ color: color.primary[500] });
globalStyle(`${rooms} ${availableSeat}`, {
  vars: { '--glyph-paint': color.neutral[300] },
});
globalStyle(`${rooms} ${seatGroup}`, { color: color.neutral[600], gap: 5 });
globalStyle(`${rooms} ${seatGroup} strong`, {
  ...typography.bodyMStrong,
  color: '#5445BC',
  marginLeft: 5,
});
export const lobbyEmpty = style({
  selectors: {
    'tbody tr > td&:only-child': {
      height: 'max(166px, min(582px, 100dvh - 284px))',
      border: 0,
      padding: 0,
      gridColumn: '1 / -1',
      width: 'auto',
      textAlign: 'center',
      verticalAlign: 'middle',
    },
  },
});
globalStyle(`${lobbyEmpty} h3`, {
  ...typography.title,
  margin: 0,
  color: color.neutral[900],
});

globalStyle(`${rooms} ${seatGroup} svg + svg`, { marginLeft: 3 });
globalStyle(`${rooms} td > button:enabled:hover`, {
  background: color.periwinkle[500],
});

globalStyle(`${rooms} ${seatGroup} svg`, { transform: 'scale(1.2)' });
