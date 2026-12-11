import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const playback = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[24],
  width: '100%',
});

export const player = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  width: '308px',
  maxWidth: '100%',
  padding: space[8],
  borderRadius: radius.full,
  background: color.neutral[0],
});

export const control = style({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: space[32],
  height: space[32],
  padding: 0,
  border: 0,
  borderRadius: radius.full,
  background: color.neutral[900],
  color: color.neutral[0],
  cursor: 'pointer',
  ':focus-visible': {
    outline: `2px solid ${color.primary[500]}`,
    outlineOffset: space[4],
  },
});

export const playIcon = style({
  width: 0,
  height: 0,
  marginLeft: '2px',
  borderTop: '6px solid transparent',
  borderBottom: '6px solid transparent',
  borderLeft: '9px solid currentColor',
});

export const stopIcon = style({
  width: space[12],
  height: space[12],
  borderRadius: '2px',
  background: 'currentColor',
});

export const track = style({
  flex: 1,
  overflow: 'hidden',
  height: space[4],
  borderRadius: radius.full,
  background: color.primary[100],
});

export const progress = style({
  display: 'block',
  height: '100%',
  borderRadius: 'inherit',
  background: color.primary[500],
});

export const duration = style({
  ...typography.bodySStrong,
  paddingRight: space[12],
  color: color.neutral[600],
  fontVariantNumeric: 'tabular-nums',
});

export const waveform = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '164px',
  height: space[16],
  marginBottom: space[8],
  selectors: { '&[data-visible=false]': { visibility: 'hidden' } },
});

export const bar = style({
  width: '3px',
  borderRadius: radius.full,
  background: color.neutral[300],
  selectors: { '&[data-active=true]': { background: color.primary[500] } },
});
