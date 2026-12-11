import { globalStyle, style } from '@vanilla-extract/css';
import { dot } from '@/components/common/Timer.css';
import { color, radius, space, typography } from '@/styles/token';

const shadow = `0 6px 20px ${color.neutral[900]}12`;
const floatingShadow = `0 4px 16px ${color.neutral[900]}14`;

export const panel = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  width: 'min(100%, 408px)',
  gap: space[12],
  padding: space[16],
  borderRadius: radius[16],
  background: color.neutral[0],
  color: color.neutral[900],
  boxShadow: shadow,
  wordBreak: 'keep-all',
});
export const sheet = style([
  panel,
  {
    width: 'min(100%, 288px)',
    gap: space[8],
    boxShadow: `0 13px 36px ${color.neutral[900]}29`,
  },
]);
export const title = style({ ...typography.bodyMStrong });
export const note = style({ ...typography.tag, color: color.neutral[500] });
export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
});
export const sheetHeader = style([
  row,
  { ...typography.tag, color: color.neutral[500] },
]);
export const sheetClose = style({
  marginLeft: 'auto',
  color: color.neutral[700],
});
export const spread = style([
  row,
  { justifyContent: 'space-between', flexWrap: 'wrap' },
]);
export const list = style({
  ...typography.tag,
  display: 'grid',
  gap: space[4],
  margin: 0,
  padding: `${space[8]} ${space[12]} ${space[8]} ${space[32]}`,
  background: color.neutral[25],
  borderRadius: radius[8],
});
globalStyle(`${list} li::marker`, { color: color.primary[600] });
export const action = style({
  ...typography.bodySStrong,
  padding: space[8],
  textAlign: 'center',
  color: color.neutral[0],
  background: color.neutral[900],
  borderRadius: radius[8],
});
export const practiceAction = style([
  action,
  {
    color: color.primary[600],
    background: color.primary[50],
  },
]);
export const question = style({
  padding: `${space[12]} ${space[16]}`,
  borderRadius: radius[12],
  background: color.neutral[25],
});
export const selectedQuestion = style([
  question,
  {
    ...typography.bodySStrong,
    color: color.primary[600],
    background: color.primary[50],
  },
]);

export const faces = style({
  display: 'flex',
  justifyContent: 'center',
  width: '100%',
});
export const arrivalTimer = style({
  selectors: {
    'div&': {
      minHeight: '42px',
      paddingInline: space[16],
      boxShadow: floatingShadow,
    },
  },
});
globalStyle(`${arrivalTimer} ${dot}`, {
  width: space[8],
  height: space[8],
  background: color.success[400],
});
export const roomLabel = style({
  marginRight: space[12],
  paddingRight: space[12],
  borderRight: `1px solid ${color.neutral[500]}`,
});
export const face = style({
  display: 'block',
  width: 'min(76px, 27%)',
  height: 'auto',
  selectors: { '& + &': { marginLeft: `-${space[12]}` } },
});
export const helper = style({
  width: space[40],
  height: space[40],
});
export const ready = style({
  ...typography.bodySStrong,
  padding: `${space[8]} ${space[16]}`,
  background: color.neutral[0],
  borderRadius: radius.full,
  boxShadow: shadow,
});
export const hint = style({
  ...typography.bodySStrong,
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[8],
  padding: `${space[8]} ${space[16]} ${space[8]} ${space[8]}`,
  borderRadius: radius[12],
  background: color.neutral[900],
  color: color.neutral[0],
  boxShadow: floatingShadow,
});
globalStyle(`${hint} kbd`, { width: '56px', lineHeight: '22px' });
export const recording = style({ alignSelf: 'flex-start' });

export const reward = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  isolation: 'isolate',
  '::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    background: `radial-gradient(ellipse closest-side, ${color.periwinkle[200]}99, transparent)`,
  },
});
export const pass = style({ display: 'block' });
export const count = style([
  action,
  {
    position: 'absolute',
    top: `-${space[8]}`,
    left: `calc(50% + ${space[32]})`,
    paddingInline: space[16],
    borderRadius: radius.full,
  },
]);
export const keywords = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: space[4],
});
export const keyword = style({
  ...typography.tag,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[8],
  paddingBlock: space[8],
  textAlign: 'center',
  selectors: { '& + &': { borderLeft: `1px solid ${color.neutral[100]}` } },
});
