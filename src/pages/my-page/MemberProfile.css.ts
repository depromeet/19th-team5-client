import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
export const toast = style({
  position: 'fixed',
  top: 96,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 1,
});

export const portrait = style({
  display: 'grid',
  justifyItems: 'center',
  gap: space[12],
  ...typography.title,
});
export const frame = style({ position: 'relative' });
export const edit = style({
  position: 'absolute',
  bottom: 0,
  right: 0,
  display: 'grid',
  placeItems: 'center',
  width: 44,
  height: 44,
  background: color.neutral[700],
  color: color.neutral[0],
  borderRadius: radius.full,
  ':focus-within': {
    outline: `2px solid ${color.primary[500]}`,
    outlineOffset: 3,
  },
});
globalStyle(`${edit} select`, {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  cursor: 'pointer',
});
