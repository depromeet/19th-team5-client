import { createVar, fallbackVar, style } from '@vanilla-extract/css';
import { color, gradient, space, typography } from '@/styles/token';

/** GNB가 보이도록 두 서류 화면은 헤더 아래 영역만 덮는다. */
export const gnbHeight = createVar();
const top = fallbackVar(gnbHeight, space[80]);

export const documentDialog = style({
  position: 'fixed',
  inset: `${top} 0 0`,
  height: `calc(100dvh - ${top})`,
  maxWidth: 'none',
  maxHeight: 'none',
  color: color.neutral[900],
  overflowY: 'auto',
  selectors: {
    'dialog&': {
      width: '100%',
      margin: 0,
      padding: `${space[40]} ${space[24]}`,
      borderRadius: 0,
      boxShadow: 'none',
    },
    'dialog&[open]': { display: 'block' },
    'dialog&::backdrop': { background: 'transparent' },
  },
});

export const overlay = style([
  documentDialog,
  { selectors: { 'dialog&': { background: color.neutral[25] } } },
]);

export const auroraOverlay = style([
  documentDialog,
  { selectors: { 'dialog&': { background: gradient.background.auroraGlow } } },
]);

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[32],
  width: '100%',
  maxWidth: '1224px',
  height: '100%',
  minHeight: '640px',
  marginInline: 'auto',
  '@media': {
    '(max-width: 700px)': {
      height: 'auto',
      minHeight: '100%',
      gap: space[16],
    },
  },
});

export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
});

export const titleGroup = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
});

export const actions = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: space[16],
});

export const backButton = style({
  selectors: {
    'button&': {
      width: space[40],
      height: '44px',
      color: color.neutral[900],
    },
  },
});

export const title = style({
  ...typography.h1,
  margin: 0,
  '@media': {
    '(max-width: 700px)': { ...typography.h2 },
  },
  color: color.neutral[900],
});
