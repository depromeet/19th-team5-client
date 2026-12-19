import { globalStyle, style } from '@vanilla-extract/css';
import * as resume from '@/pages/signup/resume/ResumeEditorPage.css';
import { color, radius, space, typography } from '@/styles/token';
import * as page from './MyPage.css';

export const panel = style([page.panel, { gap: space[32] }]);
globalStyle(`${panel} > h1`, { marginBottom: 8 });
globalStyle(`${panel} > ${page.stack}`, { marginBottom: space[16] });
globalStyle(`${panel} > ${page.actions}`, { marginTop: space[16] });
globalStyle(`${panel} > ${page.stack} h2`, {
  ...typography.bodyLStrong,
  color: color.neutral[700],
});
globalStyle(`${panel} > ${page.fields}`, { gap: space[48] });
globalStyle(`${panel} ${resume.section}`, { marginTop: 0 });
globalStyle(`${panel} > ${resume.section} + ${resume.section}`, {
  marginTop: space[16],
});
globalStyle(`${panel} ${resume.sectionTitle}`, {
  borderBottom: `1px solid ${color.neutral[400]}`,
});
globalStyle(`${panel} ${resume.section}:focus-within ${resume.sectionTitle}`, {
  borderColor: color.neutral[900],
  boxShadow: `inset 0 -1px ${color.neutral[900]}`,
});
globalStyle(`${panel} > ${page.actions} button`, {
  minHeight: 56,
  paddingInline: space[24],
  borderRadius: radius[16],
  ...typography.bodyMStrong,
  '@media': {
    '(max-width:600px)': {
      paddingInline: 12,
      minHeight: 44,
      ...typography.bodySStrong,
    },
  },
});

export const toast = style({
  position: 'fixed',
  top: 96,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 1,
});

export const dialog = style([
  page.modal,
  {
    padding: space[40],
    '@media': { '(max-width:600px)': { padding: space[24] } },
  },
]);
globalStyle(`${dialog} > h2`, { ...typography.h3, paddingRight: 44 });
globalStyle(`${dialog} > p`, {
  ...typography.bodyS,
  color: color.neutral[500],
  paddingRight: 44,
});
export const close = style({
  position: 'absolute',
  top: 48,
  right: 40,
  width: 44,
  height: 44,
  padding: 0,
  '@media': { '(max-width:600px)': { top: 24, right: 24 } },
});
export const body = style({
  selectors: { [`${dialog} > &`]: { marginTop: space[20] } },
});
export const career = style({
  position: 'relative',
  display: 'grid',
  gap: space[8],
  ...typography.bodySStrong,
});
globalStyle(`${career} select`, {
  ...typography.bodyM,
  appearance: 'none',
  borderRadius: radius[12],
  height: 52,
  paddingInline: '16px 48px',
});
globalStyle(`${career} svg`, {
  position: 'absolute',
  right: 16,
  bottom: 14,
  pointerEvents: 'none',
});
export const password = style({
  selectors: {
    [`${dialog} &:disabled`]: {
      whiteSpace: 'normal',
      marginTop: -12,
      minHeight: 72,
      padding: '12px 24px',
      borderRadius: radius[12],
      textAlign: 'left',
      justifyContent: 'space-between',
      color: color.neutral[900],
      ...typography.bodyMStrong,
    },
  },
});
globalStyle(`${password} small`, {
  display: 'block',
  color: color.neutral[500],
  marginTop: 4,
  ...typography.bodyS,
});
export const portrait = style({
  display: 'grid',
  justifyItems: 'center',
  gap: space[16],
  ...typography.h3,
});
export const frame = style({ position: 'relative' });
export const avatar = style({
  selectors: {
    [`${frame} > &`]: {
      display: 'block',
      width: 177,
      height: 177,
      background: color.neutral[25],
    },
  },
});
globalStyle(`${avatar} img`, {
  objectFit: 'contain',
  objectPosition: 'bottom',
});
export const edit = style({
  position: 'absolute',
  bottom: 0,
  right: 0,
  display: 'grid',
  placeItems: 'center',
  width: 48,
  height: 48,
  border: `2px solid ${color.neutral[0]}`,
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
