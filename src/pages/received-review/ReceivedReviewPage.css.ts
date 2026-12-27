import { globalStyle, style } from '@vanilla-extract/css';
import * as interview from '@/components/review/ReviewLayout.css';
import { color, gradient, radius, space, typography } from '@/styles/token';

const mobile = '(max-width: 760px)';

export const reviewSheet = style([
  interview.sheet,
  { display: 'grid', gap: space[32] },
]);
export const panel = style({ display: 'grid', gap: space[32], minWidth: 0 });
export const section = style({ display: 'grid', gap: space[24], minWidth: 0 });
export const sectionHeading = style([interview.stack, { gap: space[4] }]);
export const sectionTitle = style({ ...typography.title });
export const keywordCaption = style([
  interview.stack,
  { gap: space[4], marginTop: space[4] },
]);

export const interviewer = style({
  display: 'grid',
  gap: space[12],
  padding: `${space[16]} ${space[24]}`,
  background: color.neutral[25],
  borderRadius: radius[12],
  '@media': { [mobile]: { padding: space[16] } },
});
export const profileRow = style([interview.row, { flexWrap: 'wrap' }]);
export const profile = style([interview.inline, { minWidth: 0 }]);
export const avatar = style({ width: 40, height: 40, flexShrink: 0 });
export const profileText = style({ display: 'grid', minWidth: 0 });
export const profileName = style({
  ...typography.bodyMStrong,
  overflowWrap: 'anywhere',
});
export const profileRole = style({
  ...typography.bodyS,
  color: color.neutral[500],
});
export const likeButton = style({ gap: space[4] });
export const comment = style({
  ...typography.bodyM,
  color: color.neutral[800],
  overflowWrap: 'anywhere',
});

export const questions = style([section, { marginTop: space[16] }]);
export const questionList = style({
  margin: 0,
  padding: `${space[8]} ${space[20]}`,
  listStyle: 'none',
  border: `1px solid ${color.neutral[400]}`,
  borderRadius: radius[16],
});
export const questionItem = style({
  ...typography.bodyLStrong,
  paddingBlock: space[16],
  overflowWrap: 'anywhere',
  selectors: { '& + &': { borderTop: `1px solid ${color.neutral[100]}` } },
});

export const envelope = style({
  width: '100%',
  height: 'auto',
  display: 'block',
});
export const cardTitle = style({ ...typography.bodyLStrong });
export const nextCard = style([
  interview.card,
  { background: gradient.background.auroraSoft },
]);
globalStyle(`${nextCard} > a`, { textDecoration: 'none' });

export const keywords = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  columnGap: space[32],
  paddingBlock: space[24],
  '@media': {
    '(max-width: 560px)': { gridTemplateColumns: '1fr', gap: space[16] },
  },
});
export const keyword = style({
  display: 'grid',
  justifyItems: 'center',
  textAlign: 'center',
  paddingInline: space[24],
  position: 'relative',
  selectors: {
    '& + &::before': {
      content: '""',
      position: 'absolute',
      left: -16,
      height: '100%',
      width: 1,
      background: color.neutral[200],
    },
  },
  '@media': {
    '(max-width: 560px)': {
      selectors: { '& + &::before': { display: 'none' } },
    },
  },
});
export const keywordIcon = style({ marginTop: space[8] });
export const summary = style({
  ...typography.bodyMStrong,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
  cursor: 'pointer',
  listStyle: 'none',
  selectors: {
    '&::-webkit-details-marker': { display: 'none' },
    '&:focus-visible': {
      outline: `2px solid ${color.primary[500]}`,
      outlineOffset: space[4],
    },
  },
});
globalStyle(`details[open] > ${summary} > svg`, {
  transform: 'rotate(180deg)',
});
export const group = style({
  padding: `${space[16]} ${space[20]}`,
  border: `1px solid ${color.neutral[200]}`,
  borderRadius: radius[16],
  selectors: { '&[open]': { borderColor: color.neutral[700] } },
});
export const groupTag = style({
  minHeight: space[24],
  ...typography.bodyS,
  selectors: {
    [`${group}[open] > summary > &`]: {
      background: color.neutral[800],
      color: color.neutral[0],
    },
  },
});
export const question = style({ marginTop: space[12] });
export const questionSummary = style([
  summary,
  {
    justifyContent: 'flex-start',
    gap: space[8],
  },
]);
globalStyle(`${questionSummary} > svg`, {
  flexShrink: 0,
  color: color.neutral[500],
  transform: 'rotate(-90deg)',
});
globalStyle(`${question}[open] > ${questionSummary} > svg`, {
  transform: 'none',
});
export const guide = style({
  background: color.primary[50],
  border: `1px solid ${color.primary[300]}`,
  borderRadius: radius[12],
  padding: `${space[12]} ${space[16]}`,
  display: 'grid',
  gap: space[4],
});
