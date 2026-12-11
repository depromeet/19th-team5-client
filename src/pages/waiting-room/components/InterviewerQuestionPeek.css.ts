import { globalStyle, style } from '@vanilla-extract/css';
import * as floating from '@/components/common/FloatingCard.css';
import { color, radius, space, typography } from '@/styles/token';
import * as peek from './DocumentPeek.css';
export const root = style({});
globalStyle(`${root} .${peek.toggle}`, {
  position: 'relative',
  background: color.neutral[900],
  borderRadius: radius[16],
});
globalStyle(`${root} .${peek.toggle}::after`, {
  content: '""',
  position: 'absolute',
  right: '-2px',
  top: '-2px',
  width: space[12],
  height: space[12],
  borderRadius: radius.full,
  background: color.danger[500],
  border: `2px solid ${color.neutral[0]}`,
});
globalStyle(`${root} .${peek.iconBadge}`, {
  background: color.neutral[100],
  color: color.neutral[800],
});
globalStyle(`${root} ${floating.footer} button`, {
  background: color.neutral[800],
});
globalStyle(`${root} aside${peek.card}`, {
  maxWidth: `min(360px, calc(100vw - 2 * ${space[16]}))`,
});
export const counts = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  borderRadius: radius[12],
  padding: space[16],
  background: color.sky[50],
  color: color.neutral[600],
});
export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: space[12],
});
globalStyle(`${row} strong`, { color: color.sky[600] });
