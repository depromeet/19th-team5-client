import { globalStyle, style } from '@vanilla-extract/css';
import * as result from '@/pages/received-review/ReceivedReviewPage.css';
import { color, typography } from '@/styles/token';
import * as page from '../MyPage.css';

globalStyle(`${page.answer} ${page.notice}`, { display: 'grid', gap: 4 });
globalStyle(`${page.answer} strong`, {
  ...typography.bodyMStrong,
  color: color.neutral[600],
});

export const guide = style([
  result.guide,
  {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    background: `radial-gradient(40% 60% at 10% 10%, ${color.sky[50]} 0%, ${color.neutral[0]} 100%),
      radial-gradient(75% 90% at 50% 50%, ${color.periwinkle[50]} 0%, ${color.neutral[0]} 100%),
      ${color.neutral[0]}`,
    backgroundBlendMode: 'multiply, multiply, normal',
    borderColor: color.periwinkle[600],
  },
]);
globalStyle(`${page.answer} ${guide} strong`, { color: color.periwinkle[600] });
