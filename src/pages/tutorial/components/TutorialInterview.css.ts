import { globalStyle, style } from '@vanilla-extract/css';
import * as panel from '@/pages/waiting-room/components/LiveParticipantsPanel.css';
import { space } from '@/styles/token';

export const scene = style({ height: '100%' });

// 면접관은 하단 질문 시트 위의 공간에 맞춰 3D 장면을 그린다.
export const interviewerScene = style({
  height: 'clamp(200px, calc(160dvh - 720px), 100%)',
  maskImage: 'linear-gradient(black 78%, transparent)',
});

export const participants = style({
  position: 'absolute',
  top: space[32],
  left: '36px',
  '@media': {
    '(max-width: 1500px)': { top: space[16], left: space[16] },
    '(max-width: 1100px)': { display: 'none' },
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
