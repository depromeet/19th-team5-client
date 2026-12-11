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
export const dateFilter = style({
  font: 'inherit',
  color: color.neutral[600],
  border: '1px solid #dfe5ef',
  borderRadius: 8,
  padding: 6,
  background: 'white',
});
export const lobbyGrid = style({
  display: 'grid',
  gap: 16,
  gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
  '@media': {
    '(max-width:880px)': { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' },
    '(max-width:600px)': { gridTemplateColumns: '1fr' },
  },
});
export const lobbyRoom = style({
  display: 'grid',
  gap: 16,
  alignContent: 'space-between',
  padding: 'clamp(16px,1.6vw,24px)',
  borderRadius: 16,
  border: '1px solid #dce1f4',
  background: 'linear-gradient(125deg,#f1f7ff,#fff)',
});
export const lobbyEmpty = style({
  minHeight: 'clamp(270px,45vh,550px)',
  display: 'grid',
  placeContent: 'center',
  justifyItems: 'center',
  gap: 12,
  textAlign: 'center',
});
globalStyle(`${lobbyEmpty} h3`, { ...typography.h2, margin: 0 });
globalStyle(`${lobbyEmpty} p`, { color: color.neutral[500], margin: 0 });
globalStyle(`${lobbyEmpty} button`, { width: 'min(280px,100%)', marginTop: 8 });
