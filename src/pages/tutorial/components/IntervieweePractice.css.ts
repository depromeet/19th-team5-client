import { style } from '@vanilla-extract/css';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import { color, radius, space, typography } from '@/styles/token';

const short = '(max-height: 420px)';

export const dock = style([
  room.dock,
  { '@media': { [short]: { bottom: space[8] } } },
]);

export const endHint = style({
  ...typography.bodySStrong,
  position: 'absolute',
  bottom: `calc(100% + ${space[12]})`,
  left: '50%',
  transform: 'translateX(-50%)',
  padding: `${space[8]} ${space[16]}`,
  background: color.neutral[800],
  color: color.neutral[0],
  borderRadius: radius.full,
  whiteSpace: 'nowrap',
});

export const card = style({
  position: 'absolute',
  top: '120px',
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 1680px)': {
      selectors: { 'div&': { width: 'calc(100% - 704px)' } },
    },
    '(max-width: 1430px)': { top: '164px' },
    '(max-width: 1100px)': { selectors: { 'div&': { width: '100%' } } },
    '(max-height: 700px), (max-width: 640px)': {
      selectors: { 'div&': { padding: space[16] } },
    },
    [short]: {
      top: '136px',
      selectors: { 'div&': { padding: space[8], gap: space[4] } },
    },
  },
});

// 두 번째 질문은 위쪽 발화 상태와 아래쪽 마이크 종료 안내 사이에 둔다.
export const followUp = style([
  card,
  { '@media': { [short]: { top: '112px' } } },
]);

export const question = style({
  display: 'block',
  color: color.primary[500],
  '@media': {
    '(max-width: 1500px)': { ...typography.h2 },
    '(max-height: 700px), (max-width: 640px)': { ...typography.h3 },
    [short]: { ...typography.title },
  },
});

export const tag = style({
  position: 'absolute',
  top: space[24],
  right: space[24],
  '@media': { '(max-width: 1200px)': { position: 'static' } },
});
