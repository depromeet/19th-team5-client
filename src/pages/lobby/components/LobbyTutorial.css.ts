import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import * as lobby from '../LobbyPage.css';

const dim = `${color.neutral[900]}99`;
const compact = '(max-height: 480px), (max-width: 520px)';

export const spot = style({
  position: 'absolute',
  borderRadius: radius[24],
  boxShadow: `0 0 0 150vmax ${dim}`,
});

export const overlay = style({
  selectors: {
    'dialog&': {
      width: '100%',
      height: '100%',
      maxWidth: 'none',
      maxHeight: 'none',
      padding: 0,
      overflow: 'hidden',
      borderRadius: 0,
      background: 'transparent',
      boxShadow: 'none',
      WebkitFontSmoothing: 'antialiased',
    },
    [`dialog&:has(.${spot})::backdrop`]: { background: 'transparent' },
  },
});

const touring = `body:has(.${overlay}[open])`;
globalStyle(`${touring} .${lobby.sceneError}`, { display: 'none' });
globalStyle(`${touring} .${lobby.float}`, {
  padding: 0,
  '@media': {
    '(min-width: 520px) and (max-height: 420px)': { bottom: space[12] },
  },
});
globalStyle(`${touring} .${lobby.clock}`, { margin: 0 });

export const pointer = style({
  position: 'absolute',
  width: space[20],
  height: space[8],
  background: color.neutral[0],
  clipPath: 'polygon(0 0, 50% 100%, 100% 0)',
  transform: 'translateX(-50%)',
  selectors: {
    '&[data-below=true]': { transform: 'translateX(-50%) rotate(180deg)' },
  },
});

export const card = style({
  selectors: {
    'aside&': {
      position: 'absolute',
      gap: space[12],
      width: '360px',
      maxWidth: 'calc(100% - 24px)',
      maxHeight: 'calc(100% - 24px)',
      overflowY: 'auto',
      wordBreak: 'keep-all',
    },
    'aside&:only-child': {
      inset: 0,
      margin: 'auto',
      width: '484px',
      height: 'fit-content',
    },
  },
  '@media': {
    '(min-width: 1024px) and (min-height: 720px)': {
      selectors: { 'aside&:only-child': { top: space[20], left: '124px' } },
    },
    [compact]: {
      selectors: { 'aside&': { gap: space[8], padding: space[16] } },
    },
    '(max-height: 380px)': {
      selectors: { 'aside&': { gap: space[4], padding: space[12] } },
    },
  },
});
globalStyle(`.${card} h2`, {
  margin: 0,
  '@media': { [compact]: { ...typography.title } },
});
globalStyle(`.${overlay} .${card} h2 + p`, {
  margin: 0,
  whiteSpace: 'pre-line',
  color: color.neutral[500],
  lineHeight: '26px',
  '@media': { [compact]: { ...typography.bodyS } },
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  ...typography.bodyS,
  color: color.neutral[500],
  selectors: { 'div&': { margin: 0 } },
});
globalStyle(`.${row} > div`, { marginRight: 'auto' });
export const next = style({
  selectors: { 'button&': { padding: `${space[8]} ${space[20]}` } },
});

export const keys = style({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-end',
  gap: space[32],
  padding: `26px ${space[20]}`,
  background: color.neutral[50],
  color: color.neutral[500],
  borderRadius: radius[16],
  ...typography.bodyS,
  '@media': {
    [compact]: { padding: space[12], gap: space[16] },
    '(max-height: 380px)': { padding: space[4] },
  },
});
globalStyle(`${keys} > div`, {
  display: 'grid',
  gap: space[12],
  textAlign: 'center',
});
globalStyle(`${keys} kbd`, {
  display: 'grid',
  placeItems: 'center',
  height: '34px',
  width: '132px',
  background: color.neutral[0],
  borderRadius: radius[8],
  color: color.neutral[700],
  boxShadow: `0 2px 0 ${color.neutral[200]}, inset 0 0 0 1px ${color.neutral[100]}`,
  ...typography.bodySStrong,
  '@media': { [compact]: { width: '90px', height: '24px' } },
});
export const arrows = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: '6px',
});
globalStyle(`.${arrows} kbd`, {
  width: '36px',
  '@media': { [compact]: { width: '24px' } },
});
globalStyle(`.${arrows} kbd:first-child`, { gridColumn: '2' });
globalStyle(`.${arrows} kbd:nth-child(2)`, { gridColumn: '1' });
