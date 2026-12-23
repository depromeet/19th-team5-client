import { globalStyle, style } from '@vanilla-extract/css';
import { color, gradient, typography } from '@/styles/token';
import * as layout from '../ReservationLayout.css';

export const dialog = style([
  layout.dialog,
  {
    wordBreak: 'keep-all',
    '@media': {
      '(max-width: 480px)': { selectors: { 'dialog&': { padding: 16 } } },
    },
  },
]);
export const illustration = style({
  display: 'grid',
  placeItems: 'center',
  minHeight: 177,
  color: color.neutral[800],
  background: `radial-gradient(ellipse 50% 55%, ${color.periwinkle[100]}, transparent 72%)`,
  selectors: {
    '&[data-shortage=true]': {
      color: color.danger[500],
      background: `radial-gradient(ellipse 50% 55%, ${color.danger[500]}24, transparent 72%)`,
    },
  },
});
globalStyle(`${illustration} svg`, { transform: 'rotate(-15deg)' });
export const facts = style([
  layout.receiptFacts,
  {
    gap: 10,
    padding: '16px clamp(12px, 3vw, 24px)',
    selectors: { 'dl&': { margin: 0 } },
  },
]);
globalStyle(`${dialog} ${facts} dd`, {
  ...typography.bodyMStrong,
  color: color.neutral[900],
  alignSelf: 'center',
});
globalStyle(`${dialog} ${facts} dd[data-balance]`, {
  color: color.primary[500],
});
export const info = style({ selectors: { 'div&': { marginTop: 24 } } });
export const actions = style([
  layout.bookingFooter,
  { '@media': { '(max-width:480px)': { gridAutoFlow: 'row' } } },
]);
export const warning = style({
  selectors: { 'p&': { color: color.danger[500] } },
});
export const pass = style({
  position: 'relative',
  isolation: 'isolate',
  overflow: 'hidden',
  display: 'grid',
  gap: 8,
  minHeight: 232,
  textAlign: 'left',
  padding: 24,
  background: gradient.surface.deepInk,
  borderRadius: 16,
  color: 'white',
  selectors: {
    '&::before, &::after': {
      content: '""',
      position: 'absolute',
      bottom: 57,
      width: 24,
      height: 24,
      background: 'white',
      borderRadius: '50%',
    },
    '&::before': { left: -12 },
    '&::after': { right: -12 },
  },
});
export const watermark = style({
  position: 'absolute',
  zIndex: -1,
  right: 0,
  bottom: -26,
  width: 220,
  height: 'auto',
});
export const time = style({
  ...typography.h1,
  color: color.periwinkle[50],
  '@media': { '(max-width:540px)': typography.h3 },
});
export const entry = style({
  ...typography.bodyL,
  marginTop: 12,
  paddingTop: 20,
  borderTop: `2px dashed ${color.primary[500]}`,
  display: 'flex',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 4,
});
export const logo = style({ filter: 'brightness(2.3)' });
export const subtitle = style({
  ...typography.bodyM,
  color: color.neutral[300],
});
