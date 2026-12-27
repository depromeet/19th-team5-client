import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

export const avatar = style({
  width: space[40],
  height: space[40],
  selectors: {
    'button &': {
      width: space[32],
      height: space[32],
      marginInlineEnd: space[8],
    },
  },
});
