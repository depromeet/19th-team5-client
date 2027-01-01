import { globalStyle, style } from '@vanilla-extract/css';
import { logo } from '@/components/common/GNB.css';
import { color, radius, space, typography } from '@/styles/token';

const mobile = '(max-width: 640px)';

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  color: color.neutral[900],
  background: [
    `radial-gradient(118% 83.53% at 127.64% 133.61%, ${color.primary[200]}A3, transparent)`,
    `radial-gradient(158.65% 115.22% at -36.18% -35.86%, ${color.sky[400]}78, transparent)`,
    color.neutral[0],
  ].join(', '),
  backgroundBlendMode: 'multiply',
  selectors: {
    '&[data-screen="loginError"]': { background: color.neutral[100] },
  },
});

globalStyle(
  `${page}:is([data-screen^="login"], [data-screen="signup"]) ${logo}`,
  { transform: 'translateY(5px)' },
);
globalStyle(`${page} nav`, {
  '@media': {
    '(min-width: 300px) and (max-width: 640px)': {
      order: 0,
      width: 'auto',
      marginInlineStart: 'auto',
    },
  },
});
globalStyle(`${page} header > div`, {
  '@media': { [mobile]: { paddingBlock: 0, columnGap: space[16] } },
});
globalStyle(`${page} nav a`, { color: color.neutral[900] });
globalStyle(`${page} header a`, { textDecoration: 'none' });

export const main = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  flex: 1,
  placeItems: 'center',
  padding: space[24],
  backgroundColor: `${color.neutral[900]}73`,
  position: 'relative',
  '::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    backdropFilter: 'blur(7px)',
    pointerEvents: 'none',
  },
  '@media': { [mobile]: { padding: space[16] } },
});

export const card = style({
  position: 'relative',
  width: '100%',
  maxWidth: '600px',
  padding: space[40],
  borderRadius: radius[24],
  backgroundColor: color.neutral[0],
  boxShadow: '0 20px 56px rgb(18 23 28 / 16%)',
  selectors: {
    [`${page}:not([data-screen="reset"]) &`]: {
      WebkitFontSmoothing: 'antialiased',
    },
    // A-02의 636px 카드에서 링크 행 아래 여백은 38px이다.
    [`${page}[data-screen^="login"] &`]: {
      '@media': { '(min-width: 641px)': { paddingBottom: 38 } },
    },
  },
  '@media': {
    [mobile]: { padding: space[24] },
    '(max-width: 360px)': { paddingInline: space[16] },
  },
});

globalStyle(`${card} input::placeholder`, {
  '@media': { '(max-width: 360px)': { fontSize: '14px' } },
});

export const title = style({ ...typography.h3, margin: 0 });
export const brand = style([title, { marginBottom: space[24] }]);
export const description = style({
  ...typography.bodyM,
  selectors: {
    [`${page}:not([data-screen="reset"]) &`]: { lineHeight: '26px' },
  },
  color: color.neutral[500],
  margin: `${space[8]} 0 ${space[24]}`,
});
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[16],
  marginBottom: space[24],
});
export const loginFields = style([
  fields,
  { minHeight: 204, alignContent: 'start' },
]);
export const links = style({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: space[4],
  marginTop: '28px',
});
export const loginLinks = style([links, { marginTop: '96px' }]);
export const divider = style({
  width: 1,
  height: 11,
  background: color.neutral[300],
});
export const link = style({
  ...typography.bodySStrong,
  color: color.neutral[500],
  textDecoration: 'none',
  padding: '6px 12px',
  ':hover': { textDecoration: 'underline' },
});
export const signupLink = style([link, { color: color.periwinkle[500] }]);
export const forgotLink = style([link, { color: color.neutral[400] }]);
export const error = style({
  ...typography.bodyS,
  margin: `${space[12]} 0 0`,
  color: color.danger[500],
});
export const toast = style({
  position: 'fixed',
  top: 112,
  width: 'max-content',
  pointerEvents: 'none',
  '@media': { [mobile]: { top: 88 } },
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 1,
  maxWidth: 'calc(100% - 32px)',
  selectors: { 'p&': { whiteSpace: 'normal', wordBreak: 'keep-all' } },
});
export const expired = style({
  textAlign: 'center',
  wordBreak: 'keep-all',
  selectors: { 'dialog&::backdrop': { background: `${color.neutral[900]}73` } },
});
globalStyle(`${expired} p`, { lineHeight: '26px', color: color.neutral[500] });

export const signupFields = style([fields, { gap: space[12] }]);
export const passwords = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0,1fr)',
  gap: 'inherit',
  minWidth: 0,
  border: 0,
  padding: 0,
  margin: 0,
});
