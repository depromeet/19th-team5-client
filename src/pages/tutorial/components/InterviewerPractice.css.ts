import { globalStyle, style } from '@vanilla-extract/css';
import * as textArea from '@/components/common/TextArea.css';
import * as panel from '@/pages/interview-room/components/QuestionPanel.css';
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import { color, radius, space, typography } from '@/styles/token';

export const reply = style({
  position: 'absolute',
  top: '104px',
  left: '50%',
  transform: 'translateX(-50%)',
  selectors: {
    'p&': {
      ...typography.bodySStrong,
      whiteSpace: 'normal',
      width: 'max-content',
      maxWidth: 'min(94vw, 420px)',
      wordBreak: 'keep-all',
    },
  },
});

export const sheet = style({
  selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 260px)' } },
  '@media': {
    '(max-width: 767px), (max-height: 780px)': {
      selectors: { 'dialog&': { padding: space[16], gap: space[8] } },
    },
    '(max-height: 740px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 220px)' } },
    },
    '(max-height: 540px)': {
      selectors: { 'dialog&': { maxHeight: 'calc(100dvh - 156px)' } },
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

export const memo = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  paddingTop: '60px',
  '@media': { '(max-width: 767px)': { paddingTop: 0 } },
});

export const content = style({
  display: 'grid',
  gap: space[12],
  '@media': { '(max-height: 740px)': { gap: space[8] } },
  color: color.neutral[900],
});

globalStyle(`${content} .${textArea.box}`, {
  height: '88px',
});

globalStyle(`${content} .${panel.controlsLabel}`, {
  '@media': { '(max-width: 480px)': { display: 'none' } },
});
globalStyle(`${content} .${panel.question}`, {
  '@media': { '(max-width: 480px)': { ...typography.bodyMStrong } },
});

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
globalStyle(`${header} fieldset label input:checked:enabled + span`, {
  background: color.neutral[900],
  color: color.neutral[0],
  boxShadow: 'none',
});
