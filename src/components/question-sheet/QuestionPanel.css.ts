import { globalStyle, style } from '@vanilla-extract/css';
import * as textField from '@/components/common/TextField.css';
import { color, radius, space, typography } from '@/styles/token';
import { mobile } from './QuestionSheetLayout.css';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  minHeight: 0,
  padding: space[32],
  border: `1px solid ${color.neutral[200]}`,
  borderRadius: radius[16],
  background: color.neutral[0],
  '@media': { [mobile]: { padding: space[16] } },
});
export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
});
export const heading = style({
  ...typography.bodyMStrong,
  margin: 0,
  color: color.neutral[900],
});
export const count = style({
  ...typography.caption,
  flexShrink: 0,
  padding: `${space[4]} ${space[8]}`,
  borderRadius: radius[4],
  background: color.primary[50],
  color: color.primary[600],
});
export const helper = style({
  ...typography.caption,
  margin: `${space[8]} 0 ${space[16]}`,
  color: color.neutral[500],
});
export const scrollArea = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  gap: space[16],
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  padding: '1px',
  selectors: { '&[data-empty=true]': { justifyContent: 'center' } },
});
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[16],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
export const collapsed = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  padding: space[16],
  borderRadius: radius[12],
  background: color.neutral[25],
});
export const expanded = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  padding: space[16],
  border: `1px solid ${color.neutral[300]}`,
  borderRadius: radius[12],
  background: color.neutral[0],
});
export const row = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: space[12],
});
export const number = style({
  ...typography.bodySStrong,
  flexShrink: 0,
  color: color.neutral[900],
});
export const expandButton = style({
  ...typography.bodyM,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: space[12],
  flex: 1,
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: color.neutral[900],
  textAlign: 'start',
  overflowWrap: 'anywhere',
  cursor: 'pointer',
  ':focus-visible': { outline: `2px solid ${color.primary[500]}` },
});
globalStyle(`${expandButton} svg`, {
  flexShrink: 0,
  color: color.neutral[500],
});
export const actions = style({ display: 'flex', gap: space[8] });
export const iconButton = style({
  display: 'grid',
  placeItems: 'center',
  border: 0,
  padding: 0,
  width: space[24],
  height: space[24],
  background: 'transparent',
  color: color.neutral[600],
  cursor: 'pointer',
});
export const deleteButton = style([iconButton, { color: color.danger[500] }]);
export const tags = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: space[8],
  paddingLeft: space[20],
});
globalStyle(`${tags} span`, {
  ...typography.caption,
  fontSize: '12px',
  padding: `2px ${space[8]}`,
  borderRadius: radius[4],
  background: color.neutral[0],
  color: color.neutral[600],
});
globalStyle(`${tags} span[data-complete=true]`, {
  background: color.sky[100],
  color: color.sky[700],
});
export const editorHeader = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: space[4],
});
export const fieldLabel = style({
  ...typography.bodySStrong,
  color: color.neutral[900],
});
export const requiredMark = style({ color: color.danger[500] });
export const questionField = style([
  textField.root,
  { marginBottom: space[8] },
]);
export const questionHint = style({
  ...typography.caption,
  display: 'none',
  margin: 0,
  color: color.primary[600],
  selectors: {
    [`${questionField}:focus-within &`]: { display: 'block' },
    [`${questionField}[data-invalid] &`]: {
      display: 'block',
      color: color.danger[500],
    },
  },
});
export const field = style({ marginBottom: space[8] });
globalStyle(`${field}:not(:focus-within):not([data-invalid]) > p`, {
  display: 'none',
});
globalStyle(`${field} > label`, {
  color: color.neutral[900],
  ...typography.bodySStrong,
});
globalStyle(`${field} > div`, {
  flexDirection: 'row',
  alignItems: 'flex-end',
  gap: space[8],
  height: 'auto',
  minHeight: '52px',
  borderRadius: radius[12],
});
globalStyle(`${field} textarea`, {
  fieldSizing: 'content',
  minHeight: '50px',
  paddingBlock: space[12],
});
globalStyle(`${field} > div > span`, { alignSelf: 'center', paddingBottom: 0 });
export const details = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  paddingLeft: space[20],
  margin: 0,
});
globalStyle(`${details} dt`, {
  color: color.neutral[500],
  marginTop: space[4],
});
globalStyle(`${details} dd`, {
  margin: 0,
  color: color.neutral[800],
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});
export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  flexShrink: 0,
  gap: space[8],
  paddingTop: space[24],
});
export const centered = style({ textAlign: 'center' });
