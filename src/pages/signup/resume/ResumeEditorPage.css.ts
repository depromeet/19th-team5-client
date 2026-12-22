import { globalStyle, style } from '@vanilla-extract/css';
import * as addButton from '@/components/common/AddButton.css';
import * as field from '@/components/common/TextField.css';
import { color, radius, space, typography } from '@/styles/token';
import * as signup from '../SignupLayout.css';

const narrow = '(max-width: 900px)';
export const background = style([
  signup.aurora,
  {
    minHeight: `calc(100svh - ${space[80]})`,
    color: color.neutral[900],
    paddingBlock: space[40],
    '@media': { [narrow]: { paddingBlock: space[20] } },
  },
]);
export const layout = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 808fr) minmax(0, 392fr)',
  gap: space[24],
  alignItems: 'start',
  maxWidth: 1224,
  width: `calc(100% - ${space[48]})`,
  marginInline: 'auto',
  '@media': {
    [narrow]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      width: `calc(100% - ${space[32]})`,
    },
  },
});
const surface = style({
  border: `1px solid ${color.sky[200]}`,
  borderRadius: radius[24],
  background: color.neutral[0],
  minWidth: 0,
});
export const paper = style([
  surface,
  { padding: space[48], '@media': { [narrow]: { padding: space[20] } } },
]);
globalStyle(`${paper} ${signup.notice}`, { marginTop: space[16] });
export const sidebar = style({
  display: 'grid',
  gap: space[16],
  position: 'sticky',
  top: space[16],
  '@media': {
    '(max-height: 820px), (max-width: 900px)': { position: 'static' },
  },
});
export const sideCard = style([
  surface,
  { padding: space[24], display: 'grid', gap: space[12] },
]);
export const profile = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  ...typography.bodyLStrong,
  paddingBottom: space[12],
  borderBottom: `1px solid ${color.neutral[100]}`,
});
export const radios = style({
  border: 0,
  padding: 0,
  margin: 0,
  display: 'flex',
  gap: space[8],
  flexWrap: 'wrap',
});
globalStyle(`${radios} legend`, {
  ...typography.bodySStrong,
  color: color.neutral[700],
  padding: 0,
  marginBottom: space[8],
});
export const section = style({
  marginTop: space[48],
  scrollMarginBlock: space[16],
});
export const sectionTitle = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  paddingBottom: space[16],
  borderBottom: `2px solid ${color.neutral[900]}`,
});
globalStyle(`${paper} ${sectionTitle}`, {
  borderBottom: 0,
  flexWrap: 'wrap',
  rowGap: space[16],
  paddingBottom: 0,
});
globalStyle(`${paper} ${sectionTitle}::after`, {
  content: '""',
  flexBasis: '100%',
  height: '0.5px',
  background: color.neutral[900],
});
globalStyle(`${paper}[data-filled=true] ${sectionTitle}::after`, { height: 2 });
globalStyle(`${sectionTitle} h2`, { ...typography.h3, margin: 0 });
export const number = style({
  ...typography.bodySStrong,
  color: color.neutral[500],
  marginLeft: 'auto',
  whiteSpace: 'nowrap',
});
export const help = style({
  ...typography.bodyM,
  lineHeight: '26px',
  color: color.neutral[500],
  margin: `${space[16]} 0`,
});
export const entries = style({
  marginTop: 16,
  display: 'grid',
  gap: space[16],
});
export const experience = style({
  minWidth: 0,
  border: 0,
  margin: 0,
  display: 'grid',
  gap: space[16],
  padding: space[24],
  background: color.periwinkle[50],
  borderRadius: radius[16],
  '@media': { '(max-width: 520px)': { padding: space[16] } },
});
export const itemHeading = style({
  ...typography.bodySStrong,
  color: color.neutral[500],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[8],
  minHeight: 20,
});
globalStyle(`${itemHeading} h3`, {
  ...typography.bodyLStrong,
  color: color.neutral[900],
  margin: 0,
  flex: 1,
  overflowWrap: 'anywhere',
});
globalStyle(`${itemHeading} button`, {
  padding: space[8],
  '@media': { '(pointer: fine)': { padding: 4, minHeight: 24, minWidth: 24 } },
});
globalStyle(`${experience} ${itemHeading} button`, {
  '@media': { '(pointer: fine)': { paddingBlock: 0, minHeight: 20 } },
});
globalStyle(`${entries} ${addButton.circleButton}`, { gap: 6 });
globalStyle(`${entries} ${field.input}`, { lineHeight: '160%' });
globalStyle(
  `${entries} ${field.root}:not([data-invalid]):has(textarea:not(:placeholder-shown)) ${field.count}`,
  { color: color.neutral[500] },
);
export const threeFields = style({
  display: 'grid',
  gap: space[12],
  gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
  '@media': {
    '(max-width: 600px)': {
      gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
    },
  },
});
export const rowActions = style({
  marginTop: -4,
  display: 'flex',
  justifyContent: 'flex-end',
  gap: space[8],
});
globalStyle(`${rowActions} button`, { minWidth: 84, paddingInline: space[12] });
globalStyle(`${rowActions} button:first-child:enabled:not(:only-child)`, {
  borderColor: color.neutral[300],
});
export const trash = style({ color: color.danger[500] });
export const summary = style({
  background: color.neutral[0],
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  padding: space[20],
  minHeight: 138,
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[16],
});
export const meta = style({
  ...typography.bodyS,
  color: color.neutral[500],
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space[8],
  margin: '4px 0 0',
});
globalStyle(`${meta} strong`, {
  ...typography.bodySStrong,
  color: color.primary[500],
});
globalStyle(`${meta} small`, {
  ...typography.caption,
  fontSize: 12,
  lineHeight: '16px',
});
globalStyle(`${meta} span`, { color: color.neutral[300] });
export const savedText = style({
  ...typography.bodyM,
  color: color.neutral[700],
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  margin: `${space[12]} 0 0`,
});
export const letter = style({});
globalStyle(`${letter} > div:has(textarea:not(:placeholder-shown))`, {
  height: 200,
});
export const toast = style({
  position: 'fixed',
  top: 98,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 2,
});
export const error = style({
  ...typography.bodyS,
  color: color.danger[600],
  margin: 0,
});
export const uploads = style({
  display: 'grid',
  gap: space[16],
  marginTop: space[16],
});
export const drop = style({
  ...typography.bodyMStrong,
  color: color.neutral[900],
  cursor: 'pointer',
  minHeight: 174,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space[4],
  padding: `${space[32]} ${space[24]}`,
  textAlign: 'center',
  background: color.neutral[25],
  border: `1px dashed ${color.neutral[300]}`,
  borderRadius: radius[16],
  selectors: {
    '&[data-error=true]': {
      background: color.danger[50],
      borderColor: color.danger[500],
    },
    '&[data-dragging="true"], &:hover:not([data-error=true])': {
      background: color.periwinkle[50],
    },
  },
});
export const clip = style({
  display: 'grid',
  placeItems: 'center',
  width: space[48],
  height: space[48],
  borderRadius: radius.full,
  background: color.neutral[0],
  color: color.neutral[800],
  marginBottom: space[8],
});
export const muted = style({
  ...typography.caption,
  color: color.neutral[500],
});
export const file = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  padding: space[16],
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[12],
  overflowWrap: 'anywhere',
});
globalStyle(`${drop}:has(~ ${file})`, { minHeight: 170 });
globalStyle(`${drop}:has(~ ${file}) ${muted}`, {
  fontSize: 12,
  lineHeight: '16px',
});
export const fileName = style({ ...typography.bodyMStrong, margin: 0 });
export const status = style({
  ...typography.caption,
  color: color.success[500],
  margin: `${space[4]} 0 0`,
});
export const removeFile = style({
  marginLeft: 'auto',
  flexShrink: 0,
});
export const removeFileIcon = style([
  removeFile,
  {
    padding: 0,
    minWidth: 44,
    color: color.neutral[700],
    '@media': { '(min-width: 601px) and (pointer: fine)': { minWidth: 24 } },
  },
]);
export const progressBox = style({
  display: 'grid',
  gap: space[12],
  padding: space[24],
  border: `1px solid ${color.neutral[100]}`,
  minHeight: 190,
  alignContent: 'center',
  borderRadius: radius[16],
  justifyItems: 'start',
  overflowWrap: 'anywhere',
});
globalStyle(`${progressBox} > strong`, typography.title);
globalStyle(`${progressBox} > span`, {
  ...typography.bodyM,
  color: color.neutral[700],
  lineHeight: '26px',
});
globalStyle(`${progressBox} button`, { minWidth: 98 });
export const progress = style({
  width: '100%',
  height: 6,
  appearance: 'none',
  borderRadius: radius.full,
  overflow: 'hidden',
  accentColor: color.primary[500],
  '::-webkit-progress-bar': { background: color.neutral[100] },
  '::-webkit-progress-value': { background: color.primary[500] },
});
export const qualityHeader = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  ...typography.bodyLStrong,
});
globalStyle(`${qualityHeader} strong`, {
  ...typography.title,
  color: color.primary[500],
});
export const meter = style({ display: 'flex', gap: space[4] });
globalStyle(`${meter} span`, {
  flex: 1,
  height: space[8],
  borderRadius: radius[4],
  background: color.neutral[100],
});
globalStyle(`${meter} span[data-on="true"]`, {
  background: color.primary[500],
});
export const meterLegend = style({
  ...typography.caption,
  color: color.neutral[500],
  display: 'flex',
  justifyContent: 'space-between',
  gap: space[8],
});
export const hint = style({
  ...typography.caption,
  display: 'grid',
  gap: space[4],
  background: color.neutral[25],
  marginBottom: space[12],
  padding: `${space[12]} ${space[16]}`,
  borderRadius: radius[12],
});
globalStyle(`${hint} strong`, {
  ...typography.bodySStrong,
  color: color.primary[500],
});
export const checklist = style({
  listStyle: 'none',
  padding: 0,
  margin: `${space[4]} 0`,
  display: 'grid',
  gap: space[4],
});
globalStyle(`${checklist} li`, {
  display: 'flex',
  gap: space[12],
  alignItems: 'center',
  minHeight: 48,
  paddingInline: space[12],
  borderRadius: radius[8],
  ...typography.bodyMStrong,
  color: color.neutral[700],
});
globalStyle(`${hint}:has(+ ${checklist})`, { marginBottom: 0 });
globalStyle(`${checklist} li:first-child`, {
  background: color.periwinkle[50],
  borderRadius: radius[12],
});
globalStyle(`${checklist} li[data-complete='true']`, {
  color: color.periwinkle[600],
});
globalStyle(`${checklist} li small`, {
  ...typography.caption,
  marginLeft: 'auto',
  color: color.neutral[500],
});
