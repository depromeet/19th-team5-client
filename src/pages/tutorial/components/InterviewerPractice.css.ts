import { globalStyle, style } from '@vanilla-extract/css';
import * as textArea from '@/components/common/TextArea.css';
import * as editor from '@/pages/interview-room/components/MemoEditor.css';
import * as panel from '@/pages/interview-room/components/QuestionPanel.css';
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import { color, radius, space, typography } from '@/styles/token';

export const guide = style({
  selectors: {
    'p&': {
      ...typography.bodySStrong,
      whiteSpace: 'normal',
      wordBreak: 'keep-all',
      background: color.primary[50],
      color: color.primary[700],
      paddingBlock: space[8],
      flexShrink: 0,
    },
  },
});
export const empty = style({
  ...typography.bodyM,
  margin: 0,
  padding: space[20],
  color: color.neutral[500],
  textAlign: 'center',
  wordBreak: 'keep-all',
});
export const responding = style({
  ...typography.bodySStrong,
  color: color.primary[600],
});
export const sheet = style({
  selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 126px)' } },
  '@media': {
    '(max-width: 767px), (max-height: 780px)': {
      selectors: { 'dialog&': { padding: space[16], gap: space[8] } },
    },
    '(max-height: 740px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 96px)' } },
    },
    '(max-height: 540px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 56px)' } },
    },
  },
});
globalStyle(`${sheet} .${controls.panel}`, {
  '@media': {
    '(max-height: 740px)': { minHeight: 0, padding: space[16], gap: space[8] },
  },
});

export const header = style({
  justifyContent: 'space-between',
  '@media': { '(max-width: 480px)': { gap: space[4] } },
});

globalStyle(`${header} .${controls.actions}`, {
  '@media': { '(max-width: 480px)': { gap: space[4] } },
});
globalStyle(`${header} .${controls.actions} button`, {
  '@media': { '(max-width: 480px)': { paddingInline: space[8] } },
});

export const questions = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[12],
  '@media': { '(max-height: 740px)': { gap: space[8] } },
});

export const tabs = style({
  gap: space[12],
  padding: space[8],
  '@media': { '(max-width: 960px)': { gap: space[8] } },
});
globalStyle(`${tabs} [role="tab"]`, {
  borderRadius: radius[12],
  '@media': {
    '(max-width: 960px)': { paddingInline: space[8] },
    '(max-width: 480px)': {
      ...typography.bodySStrong,
      paddingInline: space[4],
      minWidth: 0,
    },
  },
});
globalStyle(`${tabs} [role="tab"]:disabled`, {
  opacity: 0.45,
  cursor: 'not-allowed',
});

export const memo = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  paddingTop: '76px',
  paddingRight: space[12],
  '@media': { '(max-width: 767px)': { paddingTop: 0 } },
});

export const content = style({
  display: 'grid',
  gap: space[12],
  '@media': { '(max-height: 740px)': { gap: space[8] } },
  color: color.neutral[900],
});

globalStyle(`${memo} .${editor.field}`, {
  '@media': { '(max-height: 740px)': { minHeight: '120px' } },
});
globalStyle(`${memo} > div`, { display: 'flex', flex: 1 });
globalStyle(`${content} .${textArea.box}`, {
  height: '76px',
  '@media': { '(max-height: 740px)': { height: '68px' } },
});

globalStyle(`${content} .${panel.controlsLabel}`, {
  '@media': { '(max-width: 480px)': { display: 'none' } },
});
globalStyle(`${content} .${panel.question}`, {
  '@media': { '(max-width: 480px)': { ...typography.bodyMStrong } },
});

globalStyle(`${header} fieldset`, { overflow: 'visible', gap: space[16] });
globalStyle(`${header} fieldset label span`, {
  '@media': {
    '(max-width: 480px)': {
      paddingInline: space[8],
      ...typography.bodySStrong,
    },
  },
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
});
globalStyle(`${sheet} .${header} fieldset label input:checked + span`, {
  background: color.neutral[900],
  color: color.neutral[0],
  boxShadow: 'none',
});
