import { globalStyle, style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';
import {
  accent,
  container,
  divider,
  mobile,
  sectionPadding,
  tablet,
  threeColumns,
} from '../HomePage.css';

export const steps = style([container, { paddingBlock: sectionPadding }]);
export const duration = style([
  accent,
  {
    display: 'inline-block',
    width: '2.15em', // 시안의 40px 글자 크기에서 86px
    marginInlineEnd: space[4],
  },
]);
export const stepGrid = style([
  threeColumns,
  {
    marginTop: space[48],
    '@media': { [mobile]: { rowGap: space[32] } },
  },
]);
export const stepLabel = style({
  ...typography.bodyMStrong,
  color: color.primary[500],
  marginBlock: `${space[20]} ${space[4]}`,
});
export const stepTitle = style({
  ...typography.h3,
  '@media': { [tablet]: { ...typography.title } },
});
export const stepDescription = style({
  ...typography.bodyM,
  marginTop: space[4],
  lineHeight: '26px',
  color: color.neutral[500],
});
// 시안에서 STEP과 제목, 설명의 글자 기준선이 브라우저보다 1px 아래에 있다.
globalStyle(`${stepGrid} > li > :is(p, h3)`, {
  '@media': { '(min-width: 1272px)': { translate: '0 1px' } },
});
globalStyle(`${stepDescription} ${divider}`, { height: '13px' });
