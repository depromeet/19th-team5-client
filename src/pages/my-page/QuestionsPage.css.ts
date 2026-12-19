import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import * as page from './MyPage.css';

const narrow = '(max-width: 600px)';

export const panel = style([page.panel, { gap: space[32] }]);
globalStyle(`${panel} h1`, {
  '@media': {
    [narrow]: { ...typography.h3 },
    '(max-width: 380px)': { ...typography.title },
  },
});
export const group = style({ display: 'grid', gap: space[12] });
export const date = style({
  ...typography.bodyLStrong,
  color: color.neutral[400],
  '@media': { [narrow]: { ...typography.bodyMStrong } },
});
export const card = style({
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[16],
  minWidth: 0,
});
export const summary = style([
  page.summary,
  {
    ...typography.bodyLStrong,
    display: 'grid',
    gridTemplateColumns: '36px minmax(0, 1fr) 20px',
    gap: space[24],
    padding: `${space[20]} ${space[24]}`,
    borderRadius: radius[16],
    '@media': {
      [narrow]: {
        ...typography.bodyMStrong,
        gridTemplateColumns: 'auto minmax(0, 1fr) 20px',
        padding: space[16],
        gap: space[12],
      },
    },
  },
]);
export const number = style({
  ...typography.title,
  alignSelf: 'start',
  '@media': { [narrow]: { ...typography.bodyMStrong } },
});

globalStyle(`${card} > ${page.answer}`, {
  // 질문 번호와 화살표를 제외한 본문 열에 맞춘다.
  padding: '4px 76px 20px 84px',
  color: color.neutral[700],
  lineHeight: '26px',
  '@media': { [narrow]: { padding: '0 16px 16px' } },
});
globalStyle(`${card} ${page.notice}`, {
  display: 'grid',
  gap: space[4],
});
globalStyle(`${card} strong`, typography.bodyMStrong);
