import { globalStyle, style } from '@vanilla-extract/css';
import * as textArea from '@/components/common/TextArea.css';
import * as editor from '@/pages/interview-room/components/MemoEditor.css';
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import { color, radius, space, typography } from '@/styles/token';

const compact = '(max-width: 767px), (max-height: 780px)';
const narrow = '(max-width: 480px)';
const landscape = '(max-width: 767px) and (max-height: 360px)';

export const sheet = style({
  WebkitFontSmoothing: 'antialiased',
  selectors: {
    'dialog&': { gap: space[16], maxHeight: 'calc(100dvh - 126px)' },
  },
  '@media': {
    [compact]: {
      selectors: { 'dialog&': { padding: space[16], gap: space[8] } },
    },
    '(max-height: 610px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 156px)' } },
    },
    '(max-width: 767px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 228px)' } },
    },
    '(max-height: 540px)': {
      selectors: { 'dialog&': { paddingBlock: space[8], gap: space[4] } },
    },
    '(max-width: 767px) and (max-height: 540px)': {
      selectors: {
        'dialog&': { maxHeight: 'calc(100dvh - 196px)' },
        'dialog&[data-guided=false]': { maxHeight: 'calc(100dvh - 96px)' },
      },
    },
  },
});
globalStyle(`${sheet} .${controls.panel}`, {
  paddingLeft: space[32],
  background: color.neutral[25],
  '@media': {
    [compact]: { minHeight: 0, padding: space[16], gap: space[8] },
    '(max-width: 480px), (max-height: 540px)': { padding: space[8] },
  },
});

export const header = style({
  justifyContent: 'space-between',
  '@media': { [narrow]: { gap: space[4] } },
});

globalStyle(
  `${header} button:disabled, ${sheet} .${controls.row} button:disabled`,
  {
    color: color.neutral[700],
  },
);
globalStyle(`${header} button`, {
  '@media': {
    '(min-width: 768px) and (min-height: 781px)': { marginBottom: '-4px' },
    [landscape]: { width: space[40], height: space[40] },
  },
});
globalStyle(`${header} fieldset label:last-child span`, {
  '@media': { '(min-width: 481px)': { width: '98px' } },
});
globalStyle(`${header} fieldset`, { overflow: 'visible' });
globalStyle(`${sheet} .${header} fieldset label input + span`, {
  ...typography.bodySStrong,
  justifyContent: 'center',
  paddingInline: space[16],
  borderRadius: radius.full,
  background: color.neutral[0],
  color: color.neutral[700],
  boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
  '@media': {
    '(min-width: 481px)': { minWidth: '96px' },
    [narrow]: { paddingInline: space[8] },
    [landscape]: { minHeight: space[40], paddingBlock: space[4] },
  },
});
globalStyle(
  `${sheet} .${header} fieldset label input:checked + span,
  ${sheet} .${header} fieldset:not(:has(:checked)) label:first-child input:enabled + span`,
  {
    background: color.neutral[900],
    color: color.neutral[0],
    boxShadow: 'none',
  },
);

export const questions = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[16],
  '@media': { [compact]: { gap: space[8] } },
});
export const tabs = style({
  selectors: { 'div&': { gap: space[24] } },
  '@media': {
    '(min-width: 768px)': { paddingInline: space[12] },
    '(min-width: 768px) and (min-height: 781px)': { marginBottom: '1px' },
    '(max-width: 960px)': { selectors: { 'div&': { gap: space[8] } } },
  },
});
globalStyle(`${tabs} [role="tab"]`, {
  '@media': {
    '(max-height: 540px)': { minHeight: space[32], paddingBlock: space[4] },
    '(max-width: 960px)': { paddingInline: space[8] },
    [narrow]: {
      ...typography.bodySStrong,
      paddingInline: space[4],
      minWidth: 0,
    },
  },
});
export const memo = style({
  position: 'relative',
  display: 'flex',
  flex: 1,
  paddingTop: '65px',
  '@media': {
    [compact]: { paddingTop: '56px' },
    '(max-width: 767px)': { paddingTop: 0 },
    '(min-width: 768px)': {
      '::before': {
        content: '""',
        position: 'absolute',
        top: '47px',
        left: `-${space[24]}`,
        right: 0,
        borderTop: `1px solid ${color.neutral[100]}`,
      },
    },
    '(min-width: 768px) and (max-height: 540px)': {
      '::before': { top: '31px' },
    },
  },
});

globalStyle(`${memo} .${editor.field}`, {
  '@media': { [compact]: { minHeight: '120px' } },
});
globalStyle(`${memo} .${textArea.count}`, { display: 'none' });
globalStyle(`${memo} .${textArea.textarea}`, { paddingTop: space[16] });
globalStyle(`${sheet} .${controls.dock}`, {
  '@media': {
    '(min-width: 768px) and (min-height: 781px)': { marginRight: '18px' },
  },
});
export const content = style({
  display: 'grid',
  gap: space[16],
  color: color.neutral[900],
  ...typography.bodyS,
  '@media': { [compact]: { gap: space[8] } },
});
globalStyle(`${content} .${controls.question}`, {
  ...typography.title,
  fieldSizing: 'content',
  padding: 0,
  minHeight: '28px',
  maxHeight: '88px',
  color: color.neutral[900],
  '@media': { '(max-width: 960px)': { ...typography.bodyMStrong } },
});
globalStyle(`${content} .${controls.row} > span`, { marginRight: space[4] });
globalStyle(`${content} .${controls.row}`, {
  '@media': {
    '(max-width: 767px)': { flexWrap: 'wrap', justifyContent: 'flex-end' },
  },
});
globalStyle(`${content} .${controls.row} textarea`, {
  '@media': { '(max-width: 767px)': { flexBasis: '100%' } },
});
export const intent = style({
  ...typography.bodyM,
  color: color.neutral[500],
  margin: 0,
  '@media': { [compact]: { ...typography.bodyS } },
});
export const send = style({
  selectors: {
    'button&': { width: '144px', height: space[48] },
    'button&:disabled': {
      background: color.neutral[800],
      color: color.neutral[0],
    },
  },
  '@media': {
    '(max-width: 960px)': { selectors: { 'button&': { width: 'auto' } } },
  },
});
