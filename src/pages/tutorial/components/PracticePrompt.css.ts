import { style } from '@vanilla-extract/css';

export const prompt = style({
  position: 'absolute',
  top: '42%',
  left: '50%',
  whiteSpace: 'nowrap',
  transform: 'translate(-50%, -50%)',
  '@media': { '(max-height: 540px)': { top: '64%' } },
});
