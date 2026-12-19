import { style } from '@vanilla-extract/css';

export const prompt = style({
  position: 'absolute',
  top: '42%',
  left: '50%',
  whiteSpace: 'nowrap',
  transform: 'translate(-50%, -50%)',
});

export const seat = style([
  prompt,
  {
    '@media': {
      '(min-width: 1024px) and (min-height: 720px)': {
        left: '40.625%',
        top: '47%',
      },
    },
  },
]);
