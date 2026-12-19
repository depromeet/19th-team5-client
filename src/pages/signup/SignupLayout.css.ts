import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

const mobile = '(max-width: 800px)';
const compactNickname = '(max-width: 880px)';

export const aurora = style({
  background: [
    `radial-gradient(118% 83.53% at 127.64% 133.61%, ${color.primary[200]}A3, transparent)`,
    `radial-gradient(158.65% 115.22% at -36.18% -35.86%, ${color.sky[400]}78, transparent)`,
    color.neutral[0],
  ].join(', '),
  backgroundBlendMode: 'multiply',
});
export const signup = style({
  WebkitFontSmoothing: 'antialiased',
  selectors: {
    '&[data-pass=true]': {
      background: `radial-gradient(40% 60% at 10% 10%, ${color.sky[50]}, white), radial-gradient(75% 90% at 50% 50%, ${color.periwinkle[50]}, white), white`,
      backgroundBlendMode: 'multiply',
    },
  },
});

export const main = style({
  display: 'grid',
  alignItems: 'center',
  minHeight: `calc(100svh - ${space[80]})`,
  width: `calc(100% - 2 * ${space[24]})`,
  maxWidth: 1224,
  marginInline: 'auto',
  paddingBlock: space[40],
  color: color.neutral[900],
  '@media': {
    [mobile]: {
      width: `calc(100% - 2 * ${space[16]})`,
      paddingBlock: space[24],
    },
  },
});

export const step = style({
  display: 'grid',
  gridTemplateAreas: '"preview heading" "preview controls"',
  gridTemplateColumns: 'minmax(0, 600fr) minmax(0, 496fr)',
  gridTemplateRows: 'auto 1fr',
  columnGap: 'clamp(32px, calc((100vw - 1000px) * 0.38), 128px)',
  rowGap: space[32],
  '@media': {
    [mobile]: {
      gridTemplateAreas: '"heading" "preview" "controls"',
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'auto auto auto',
      rowGap: space[24],
    },
  },
});

export const heading = style({ gridArea: 'heading' });
export const title = style({
  ...typography.h1,
  margin: 0,
  wordBreak: 'keep-all',
  '@media': { [mobile]: { ...typography.h2 } },
});
export const notice = style({
  ...typography.caption,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  margin: `${space[12]} 0 0`,
  padding: `${space[12]} ${space[16]}`,
  borderRadius: radius[12],
  background: color.neutral[25],
  color: color.neutral[700],
});
export const noticeIcon = style({ flexShrink: 0, color: color.neutral[500] });

export const preview = style([
  aurora,
  {
    gridArea: 'preview',
    position: 'relative',
    overflow: 'hidden',
    minHeight: 'clamp(520px, calc(100svh - 160px), 760px)',
    borderRadius: radius[24],
    border: `1px solid ${color.sky[200]}`,
    '@media': { [mobile]: { minHeight: 'clamp(254px, 36svh, 350px)' } },
  },
]);
export const resumePreview = style([
  preview,
  {
    borderRadius: 28,
    background: color.periwinkle[50],
    border: 0,
  },
]);

export const avatarPreview = style({
  position: 'absolute',
  top: 'calc(50% - 0.5px)',
  left: '51.6%',
  height: '62.5%',
  maxWidth: '90%',
  objectFit: 'contain',
  transform: 'translate(-50%, -50%)',
});
export const turntable = style({
  position: 'absolute',
  inset: 0,
  cursor: 'grab',
  userSelect: 'none',
  touchAction: 'pan-y',
  ':active': { cursor: 'grabbing' },

  ':focus-visible': {
    outline: `2px solid ${color.primary[500]}`,
    outlineOffset: -4,
  },
});
globalStyle(`${turntable} canvas`, { transform: 'translateX(1.5%)' });
export const rotate = style({
  ...typography.caption,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  position: 'absolute',
  left: '51.5%',
  top: '87.5%',
  selectors: {
    [`${turntable}[aria-busy=true] &`]: {
      top: '50%',
      left: '50%',
      color: color.neutral[500],
    },
  },

  transform: 'translate(-50%, -50%)',
  color: color.neutral[300],
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
});
export const controls = style({
  gridArea: 'controls',
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});
export const label = style({
  ...typography.bodySStrong,
  display: 'flex',
  gap: space[4],
  marginBottom: space[8],
});
export const required = style({ color: color.danger[500] });
export const nicknameRow = style({
  display: 'flex',
  gap: space[8],
  '@media': { '(max-width: 359px)': { display: 'grid' } },
});
export const field = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  paddingInline: space[16],
  height: 52,
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[12],
  selectors: {
    '&:focus-within': {
      borderColor: color.primary[500],
      boxShadow: `inset 0 0 0 0.5px ${color.primary[500]}`,
    },
    '&[data-invalid="true"]': {
      borderColor: color.danger[500],
      boxShadow: 'none',
    },
  },
  '@media': {
    [compactNickname]: { paddingInline: space[12], gap: space[4] },
  },
});
export const input = style({
  ...typography.bodyM,
  lineHeight: '160%',
  flex: 1,
  minWidth: 0,
  width: '100%',
  border: 0,
  padding: 0,
  outline: 'none',
  color: color.neutral[900],
  background: 'transparent',
  '::placeholder': { color: color.neutral[300] },
});
export const count = style({
  ...typography.caption,
  whiteSpace: 'nowrap',
  color: color.neutral[500],
  selectors: {
    [`${field}[data-invalid="true"] &`]: { color: color.danger[500] },
  },
});
export const randomButton = style({
  selectors: {
    'button&': { minHeight: 52 },
    'button&:enabled': { background: color.neutral[900] },
  },
  minWidth: 124,
  '@media': { [compactNickname]: { minWidth: 0 } },
});
export const helper = style({
  ...typography.caption,
  margin: `${space[8]} 0 0`,
  color: color.neutral[500],
  selectors: {
    '&[data-invalid="false"]': { color: color.primary[500] },
    '&[data-invalid="true"]': { color: color.danger[500] },
  },
});
export const visuallyHidden = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});
export const choices = style({
  display: 'flex',
  gap: space[12],
  border: 0,
  padding: 0,
  minWidth: 0,
  margin: `${space[32]} 0 0`,
});
export const option = style({
  position: 'relative',
  display: 'flex',
  justifyContent: 'center',
  width: 'min(156px, calc((100% - 12px) / 2))',
  aspectRatio: '1',
  overflow: 'hidden',
  borderRadius: radius[16],
  background: color.neutral[25],
  cursor: 'pointer',
  selectors: {
    '&:has(:checked)': { background: color.primary[50] },
    '&:has(input:not(:checked))': { opacity: 0.7 },
    '&:has(:checked)::after': {
      content: '""',
      position: 'absolute',
      inset: 0,
      border: `2px solid ${color.primary[500]}`,
      borderRadius: 'inherit',
    },
    '&:has(:focus-visible)': {
      outline: `2px solid ${color.primary[500]}`,
      outlineOffset: 3,
    },
  },
});
export const portrait = style({
  height: '100%',
  maxWidth: '100%',
  objectFit: 'contain',
});
export const actions = style({
  display: 'grid',
  gap: space[12],
  marginTop: 'auto',
  paddingTop: 28,
});

export const benefits = style({
  display: 'grid',
  gap: space[12],
  listStyle: 'none',
  padding: 0,
  margin: 0,
});
export const benefit = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[16],
  minHeight: 88,
  padding: `${space[16]} ${space[20]} ${space[16]} ${space[16]}`,
  borderRadius: radius[16],
  background: color.periwinkle[50],
});
export const benefitIcon = style({
  selectors: { 'svg&': { fill: color.neutral[0] } },
});
export const benefitTitle = style({ ...typography.bodyLStrong, margin: 0 });
export const benefitText = style({
  ...typography.bodyM,
  wordBreak: 'keep-all',
  color: color.neutral[500],
  margin: `${space[4]} 0 0`,
});
export const resumeSample = style({
  position: 'absolute',
  left: '50%',
  top: '17.1%',
  transform: 'translateX(-50%)',
  height: '65%',
  maxWidth: 'calc(100% - 32px)',
  aspectRatio: '400 / 494',
  containerType: 'inline-size',
  background:
    "url('/images/signup/resumeSample.svg') center top / contain no-repeat",
});
export const sampleHeader = style({
  display: 'flex',
  alignItems: 'center',
  gap: '4cqw',
  padding: '8cqw',
});
export const samplePortrait = style({
  width: '14cqw',
  height: '14cqw',
  objectFit: 'contain',
  objectPosition: 'top',
  borderRadius: radius.full,
});
export const sampleName = style({
  ...typography.h3,
  display: 'block',
  fontSize: '6cqw',
  lineHeight: 1.33,
});
export const sampleJob = style({
  ...typography.caption,
  display: 'block',
  marginTop: '1cqw',
  fontSize: '3cqw',
  lineHeight: 1.33,
  color: color.neutral[500],
});
export const sampleCaption = style({
  ...typography.caption,
  position: 'absolute',
  top: '85.5%',
  insetInline: space[12],
  margin: 0,
  textAlign: 'center',
  color: color.neutral[500],
});
