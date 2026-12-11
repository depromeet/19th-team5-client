import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
export const dialog = style({
  width: '1016px',
  maxWidth: `calc(100vw - ${space[32]})`,
  height: `calc(100dvh - ${space[80]})`,
  maxHeight: '960px',
  padding: 0,
  overflow: 'hidden',
});
export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[16],
  padding: space[24],
  flexShrink: 0,
});
export const pdf = style({
  ...typography.caption,
  display: 'grid',
  placeItems: 'center',
  width: space[40],
  height: space[40],
  borderRadius: radius[12],
  color: color.danger[500],
  background: color.danger[50],
});
export const title = style({ ...typography.bodyMStrong });
export const description = style({ ...typography.bodyS });
export const close = style({ marginLeft: 'auto' });
export const preview = style({
  display: 'grid',
  placeItems: 'center',
  flex: 1,
  minHeight: 0,
  background: color.neutral[100],
  color: color.neutral[500],
  ...typography.bodyS,
});
export const frame = style({ width: '100%', height: '100%', border: 0 });
