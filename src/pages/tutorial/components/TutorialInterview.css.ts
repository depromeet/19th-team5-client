import { globalStyle, style } from '@vanilla-extract/css';
import * as panel from '@/pages/waiting-room/components/LiveParticipantsPanel.css';
import { color, space, typography } from '@/styles/token';

export const scene = style({ height: '100%' });

// 면접관은 하단 질문 시트 위의 공간에 맞춰 3D 장면을 그린다.
export const interviewerScene = style({
  height: 'clamp(200px, calc(160dvh - 720px), 100%)',
  maskImage: 'linear-gradient(black 78%, transparent)',
});

export const participants = style({
  position: 'absolute',
  top: '6px',
  left: '36px',
  '@media': {
    '(max-width: 1500px)': { top: space[16], left: space[16] },
    '(max-width: 1360px), (max-height: 540px)': { display: 'none' },
  },
});

export const interviewerParticipants = style([
  participants,
  { '@media': { '(max-height: 680px)': { display: 'none' } } },
]);

const short = '(max-height: 880px)';
globalStyle(`${interviewerParticipants} .${panel.list}`, {
  '@media': {
    [short]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
  },
});
globalStyle(`${interviewerParticipants} .${panel.participant}`, {
  '@media': { [short]: { paddingInline: space[4], gap: space[4] } },
});

export const notice = style({
  position: 'absolute',
  top: '34px',
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 1680px)': { top: space[20], left: '42%' },
    '(max-width: 1360px)': { left: '28%' },
    '(max-width: 1100px)': { left: '40%' },
    '(max-width: 767px)': { left: '50%', top: '84px' },
    '(max-height: 540px)': {
      top: '56px',
      left: '50%',
      selectors: {
        'p&': { ...typography.bodyS, paddingBlock: space[4] },
      },
    },
  },
});
export const seatDock = style({
  position: 'absolute',
  bottom: space[24],
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': { '(max-height: 600px)': { display: 'none' } },
});

globalStyle(`${participants} .${panel.text}`, { gap: space[4] });
globalStyle(`${participants} .${panel.list}`, { gap: space[8] });
globalStyle(`${participants} .${panel.mic}`, {
  width: space[16],
  height: space[16],
});
globalStyle(`${participants} .${panel.avatar} img`, {
  transform: 'scale(1.06)',
});
globalStyle(`${participants} .${panel.mic}[aria-label="마이크 켜짐"]`, {
  color: color.danger[500],
});
