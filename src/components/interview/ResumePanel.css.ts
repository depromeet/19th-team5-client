import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

const mobile = '(max-width: 700px)';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  minHeight: 0,
  overflow: 'hidden',
  border: `1px solid ${color.neutral[200]}`,
  borderRadius: radius[16],
  background: color.neutral[0],
});

export const tabs = style({
  selectors: {
    'div&': {
      flexShrink: 0,
      alignItems: 'flex-end',
      gap: space[24],
      paddingInline: space[32],
    },
  },
  '@media': {
    [mobile]: {
      selectors: { 'div&': { gap: space[16], paddingInline: space[16] } },
    },
  },
});

/** Figma의 서류 탭은 공통 Tabs보다 작은 14px 글자와 2px 표시줄을 쓴다. */
export const tab = style({
  selectors: {
    'button&': {
      ...typography.bodySStrong,
      minWidth: '44px',
      paddingTop: space[16],
      paddingBottom: '18px',
      paddingInline: 0,
    },
    'button&[aria-selected="true"]': { color: color.neutral[900] },
    'button&[aria-selected="false"]': { color: color.neutral[500] },
    'button&::after': {
      height: '2px',
      borderRadius: 0,
      background: color.neutral[900],
    },
    'button&:disabled': { cursor: 'not-allowed' },
  },
});

export const paper = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  gap: space[16],
  padding: space[32],
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  '@media': { [mobile]: { padding: space[16] } },
});

export const profile = style({
  display: 'flex',
  flexShrink: 0,
  alignItems: 'center',
  gap: space[12],
});

export const content = style({ minHeight: 0, flexShrink: 0 });

export const profileText = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  gap: space[4],
  minWidth: 0,
});

export const name = style({
  ...typography.bodyLStrong,
  margin: 0,
  color: color.neutral[900],
});

export const summary = style({
  ...typography.caption,
  margin: 0,
  color: color.neutral[500],
});

export const divider = style({
  flexShrink: 0,
  width: '100%',
  height: '1px',
  margin: 0,
  border: 0,
  background: color.neutral[200],
});

export const answers = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[24],
  margin: 0,
});

export const answer = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
});

export const answerQuestion = style({
  ...typography.bodySStrong,
  margin: 0,
  color: color.neutral[500],
});

export const answerText = style({
  ...typography.bodyM,
  margin: 0,
  color: color.neutral[800],
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[16],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const link = style({
  color: color.neutral[900],
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
});

export const empty = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  flex: 1,
  gap: space[16],
  minHeight: '240px',
  textAlign: 'center',
  ...typography.bodyM,
  color: color.neutral[900],
});
globalStyle(`${empty} p`, {
  ...typography.bodyS,
  margin: 0,
  color: color.neutral[500],
});
export const emptyIcon = style({
  display: 'grid',
  placeItems: 'center',
  width: space[48],
  height: space[48],
  border: `1px dashed ${color.neutral[300]}`,
  borderRadius: radius.full,
  color: color.neutral[300],
});
export const experience = style([
  answer,
  {
    borderRadius: radius[12],
    padding: space[20],
    background: color.neutral[25],
  },
]);
export const portfolio = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  padding: space[16],
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[12],
  ...typography.bodyS,
});
globalStyle(`${portfolio} strong`, { flex: 1, overflowWrap: 'anywhere' });
export const pdf = style({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: space[40],
  height: space[40],
  borderRadius: radius[12],
  background: color.danger[50],
  color: color.danger[500],
  ...typography.caption,
});
const readOnlyPanel = `${panel}:is([data-variant=interviewer], [data-variant=interviewee])`;
globalStyle(readOnlyPanel, {
  borderColor: color.neutral[100],
});
globalStyle(`${panel}[data-variant=interviewee]`, {
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
});
globalStyle(`${readOnlyPanel} ${tab}[aria-selected=true]`, {
  color: color.primary[700],
});
globalStyle(`${readOnlyPanel} ${tab}::after`, {
  background: color.primary[500],
});
globalStyle(`${panel}[data-variant=interviewee] ${content}`, {
  maxWidth: '776px',
});
globalStyle(`${panel}[data-variant=interviewer] ${paper}`, {
  paddingTop: space[32],
  gap: space[16],
  overflow: 'hidden',
});
globalStyle(`${panel}[data-variant=interviewer] ${content}`, {
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
});
globalStyle(`${panel}[data-variant=interviewer] ${answerText}`, {
  ...typography.bodyM,
  lineHeight: '28px',
});
globalStyle(`${panel}[data-variant=interviewer] ${name}`, typography.h3);
globalStyle(`${panel}[data-variant=interviewer] ${emptyIcon}`, {
  width: '56px',
  height: '56px',
});
const interviewerEmpty = `${panel}[data-variant=interviewer] ${empty}`;
// 프로필과 구분선이 차지한 높이를 보정해 안내를 서류 패널 중앙에 맞춘다.
globalStyle(interviewerEmpty, {
  flex: '1 0 auto',
  paddingBottom: '92px',
  '@media': { [mobile]: { paddingBottom: 0 } },
});
globalStyle(`${interviewerEmpty} strong`, typography.title);
globalStyle(`${interviewerEmpty} p`, typography.bodyM);
