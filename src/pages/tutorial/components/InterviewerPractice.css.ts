import { globalStyle, style } from '@vanilla-extract/css';
import * as panel from '@/pages/interview-room/components/QuestionPanel.css';
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import * as dock from '@/pages/waiting-room/components/LiveDock.css';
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
  },
});
globalStyle(`${sheet} .${controls.panel}`, {
  '@media': {
    '(max-height: 740px)': { minHeight: 0, padding: space[16], gap: space[8] },
  },
});

export const header = style({
  justifyContent: 'space-between',
});

export const questions = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: space[12],
});

globalStyle(`${sheet} .${dock.time}`, {
  '@media': {
    '(max-width: 480px)': { padding: 0 },
  },
});
globalStyle(`${sheet} .${dock.label}`, {
  '@media': {
    '(max-width: 480px)': { display: 'none' },
  },
});
globalStyle(`${sheet} .${dock.dock}`, {
  '@media': {
    '(max-width: 480px)': { gap: space[8], padding: space[8] },
  },
});

export const memo = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  paddingTop: '60px',
  '@media': { '(max-width: 767px)': { paddingTop: 0 } },
});

export const content = style({
  position: 'relative',
  display: 'grid',
  gap: space[12],
  color: color.neutral[900],
});

export const pick = style({
  position: 'absolute',
  inset: 0,
  border: 0,
  background: 'transparent',
  borderRadius: radius[8],
  cursor: 'pointer',
  ':hover': { boxShadow: `0 0 0 2px ${color.primary[300]}` },
});

globalStyle(`${content} .${panel.controls}`, {
  position: 'relative',
  zIndex: 1,
});

globalStyle(`${header} fieldset label span`, {
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
});
globalStyle(`${header} fieldset label input:checked:enabled + span`, {
  background: color.neutral[900],
  color: color.neutral[0],
  boxShadow: 'none',
});
