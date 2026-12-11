import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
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
  color: color.neutral[0],
  selectors: { 'button&': { padding: space[8] } },
});
export const visual = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space[24],
  height: '282px',
  overflow: 'hidden',
  borderRadius: radius[16],
  background: color.neutral[25],
});
export const badge = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  padding: `${space[12]} ${space[20]}`,
  borderRadius: radius.full,
  color: color.neutral[0],
  background: color.neutral[900],
  '::before': {
    content: '""',
    width: space[8],
    height: space[8],
    borderRadius: radius.full,
    background: color.success[500],
  },
});
export const avatars = style({ display: 'flex' });
export const avatar = style({
  width: space[64],
  height: space[64],
  backgroundSize: '202.72px 101.38px',
  backgroundPosition: '-9.33px -12px',
  borderRadius: radius.full,
  border: `3px solid ${color.primary[100]}`,
  marginLeft: '-4px',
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
export const peek = style({
  ...typography.caption,
  display: 'flex',
  flexDirection: 'column',
  width: '232px',
  gap: space[8],
  padding: space[16],
  background: color.neutral[0],
  borderRadius: radius[16],
  boxShadow: `0 12px 30px ${color.neutral[900]}26`,
});
globalStyle(`${peek} p`, { margin: 0, color: color.neutral[500] });
globalStyle(`${peek} ol`, {
  ...typography.caption,
  fontSize: '10px',
  margin: 0,
  padding: `${space[8]} ${space[20]}`,
  background: color.neutral[25],
  borderRadius: radius[8],
});
globalStyle(`${peek} b`, {
  textAlign: 'center',
  padding: space[8],
  borderRadius: radius[8],
  background: color.neutral[900],
  color: color.neutral[0],
});
export const questions = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  gap: space[12],
  width: '400px',
  maxWidth: '90%',
  padding: space[20],
  borderRadius: radius[16],
  background: color.neutral[0],
  boxShadow: `0 8px 24px ${color.neutral[900]}14`,
});
export const chips = style({ display: 'flex', gap: space[8] });
globalStyle(`${chips} span`, {
  padding: `${space[8]} ${space[16]}`,
  borderRadius: radius.full,
  background: color.primary[50],
  color: color.neutral[900],
});
globalStyle(`${chips} span:first-child`, {
  background: color.primary[500],
  color: color.neutral[0],
});
globalStyle(`${questions} p`, {
  margin: 0,
  padding: space[12],
  borderRadius: radius[12],
  background: color.neutral[25],
});
globalStyle(`${questions} p:first-of-type`, {
  background: color.primary[50],
  color: color.primary[600],
});
globalStyle(`${questions} b`, {
  textAlign: 'center',
  background: color.neutral[900],
  color: color.neutral[0],
  padding: space[12],
  borderRadius: radius[12],
});
export const reward = style({
  position: 'relative',
  filter: `drop-shadow(0 0 36px ${color.periwinkle[200]})`,
});
export const ticket = style({
  display: 'grid',
  placeItems: 'center',
  width: '112px',
  height: '112px',
  borderRadius: radius[24],
  transform: 'rotate(-15deg)',
  background: color.neutral[0],
  color: color.neutral[800],
  border: `1px solid ${color.neutral[100]}`,
});
export const rewardBadge = style({
  ...typography.bodySStrong,
  position: 'absolute',
  top: '-20px',
  right: '-24px',
  background: color.neutral[900],
  color: color.neutral[0],
  padding: space[12],
  borderRadius: radius.full,
});
