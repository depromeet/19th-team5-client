import { style } from '@vanilla-extract/css';
import { space, typography } from '@/styles/token';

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
  {
    maxHeight: 'max(150px, calc(100dvh - 540px))',
    overflowY: 'auto',
  },
]);

export const notice = style({
  position: 'absolute',
  top: space[32],
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 1700px)': { left: '41%', top: space[16] },
    '(max-width: 1430px)': { left: '50%', top: '96px' },
    '(max-height: 420px)': { top: '56px' },
    '(max-width: 640px)': {
      selectors: {
        'p&': {
          ...typography.bodyS,
          whiteSpace: 'normal',
          width: 'max-content',
          maxWidth: '94vw',
        },
      },
    },
  },
});
