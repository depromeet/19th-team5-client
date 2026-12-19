import { globalStyle, style } from '@vanilla-extract/css';
import * as result from '@/pages/received-review/ReceivedReviewPage.css';
import { color, gradient } from '@/styles/token';

export const guide = style([
  result.guide,
  {
    background: gradient.background.auroraSoft,
    borderColor: color.primary[500],
  },
]);
globalStyle(`${guide} strong`, { color: color.primary[600] });
