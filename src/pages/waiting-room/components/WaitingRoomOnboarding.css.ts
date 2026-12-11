import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space } from '@/styles/token';

export const dialog = style({
  overflowY: 'auto',
  padding: 0,
  background: 'transparent',
  boxShadow: 'none',
  borderRadius: 0,
  maxWidth: `calc(100vw - ${space[32]})`,
  maxHeight: `calc(100dvh - ${space[32]})`,
  selectors: { '&::backdrop': { background: color.neutral[900] } },
});
export const card = style({
  padding: space[32],
  background: color.neutral[0],
  borderRadius: radius[24],
  '@media': { '(max-width: 700px)': { padding: space[24] } },
});
export const centered = style({
  textAlign: 'center',
  selectors: { 'button + &': { marginTop: 0 } },
});
export const close = style({
  alignSelf: 'flex-end',
  marginBottom: space[16],
  selectors: { 'button&': { color: color.neutral[0] } },
});
export const visual = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space[16],
  padding: space[16],
  width: '100%',
  minHeight: '282px',
  borderRadius: radius[16],
  background: color.neutral[25],
  color: color.neutral[900],
});
export const dots = style({
  display: 'flex',
  justifyContent: 'center',
  gap: space[4],
  marginTop: space[20],
});
globalStyle(`${dots} span`, {
  width: space[8],
  height: space[8],
  borderRadius: radius.full,
  background: color.neutral[200],
});
globalStyle(`${dots} span[data-current=true]`, {
  width: space[20],
  background: color.primary[500],
});
