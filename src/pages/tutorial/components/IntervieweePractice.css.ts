import { style } from '@vanilla-extract/css';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import { color, space, typography } from '@/styles/token';

export const dock = style([
  room.dock,
  {
    display: 'grid',
    justifyItems: 'center',
    gap: space[12],
    '@media': { '(max-height: 540px)': { bottom: space[8], gap: space[8] } },
  },
]);

export const hint = style({
  selectors: {
    'p&': {
      ...typography.bodySStrong,
      paddingBlock: space[8],
      width: 'max-content',
      maxWidth: 'calc(100vw - 32px)',
      whiteSpace: 'normal',
      wordBreak: 'keep-all',
      flexWrap: 'wrap',
      justifyContent: 'center',
      textAlign: 'center',
    },
  },
});

export const card = style({
  position: 'absolute',
  top: '120px',
  left: '50%',
  transform: 'translateX(-50%)',
  selectors: {
    'div&': { width: 'min(760px, calc(100% - 704px))', padding: space[16] },
  },
  '@media': {
    '(max-width: 1600px)': { top: '96px' },
    '(max-width: 1100px)': {
      selectors: { 'div&': { width: 'min(760px,100%)' } },
    },
    '(max-height: 540px)': {
      top: '64px',
      selectors: { 'div&': { padding: space[8], gap: space[4] } },
    },
  },
});
export const question = style({
  display: 'block',
  ...typography.h2,
  color: color.primary[500],
  wordBreak: 'keep-all',
  '@media': {
    '(max-height: 700px), (max-width:1280px)': { ...typography.h3 },
    '(max-height: 420px), (max-width:640px)': { ...typography.title },
  },
});
