import { globalStyle, style } from '@vanilla-extract/css';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import { color, space, typography } from '@/styles/token';

export const dock = style([
  room.dock,
  { '@media': { '(max-height: 540px)': { bottom: space[8] } } },
]);

export const card = style({
  position: 'absolute',
  top: '122px',
  left: '50%',
  transform: 'translateX(-50%)',
  selectors: {
    'div&': {
      width: 'min(1016px, calc(100% - 760px))',
      paddingInline: space[40],
      gap: space[16],
    },
  },
  '@media': {
    '(max-width: 1600px)': { top: '100px' },
    '(max-width: 1360px)': {
      selectors: { 'div&': { width: 'min(920px, 100%)', padding: space[16] } },
    },
    '(max-height: 540px)': {
      top: '64px',
      selectors: { 'div&': { padding: space[8], gap: space[4] } },
    },
    '(max-width: 767px)': {
      top: '142px',
      selectors: { 'div&': { gap: space[8] } },
    },
    '(max-height: 540px) and (max-width: 767px)': { top: '62px' },
  },
});
export const caption = style([
  room.recipient,
  {
    ...typography.title,
    color: color.neutral[700],
    '@media': {
      '(max-width: 720px), (max-height: 540px)': { ...typography.bodySStrong },
    },
  },
]);
export const tag = style({
  position: 'absolute',
  right: '42px',
  top: space[24],
  '@media': {
    '(max-width: 1600px)': { top: space[16], right: space[16] },
    '(max-width: 560px), (max-height: 540px)': { position: 'static' },
  },
});
export const question = style({
  display: 'block',
  color: color.primary[500],
});
globalStyle(`${card} h2`, {
  '@media': {
    '(max-height: 700px), (max-width: 1440px)': { ...typography.h3 },
    '(max-height: 420px), (max-width: 640px)': { ...typography.title },
  },
});
globalStyle(`${card}:has(.${tag})`, {
  '@media': { '(max-height: 540px)': { top: '96px' } },
});
