import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  container,
  fluidImage,
  mobile,
  sectionTop,
  tablet,
  threeColumns,
} from '../HomePage.css';

export const steps = style([
  container,
  { paddingBlock: `${sectionTop} ${space[48]}` },
]);
export const stepGrid = style([
  threeColumns,
  {
    marginTop: space[48],
    '@media': { [mobile]: { rowGap: space[32] } },
  },
]);
export const stepImage = style([fluidImage, { borderRadius: radius[24] }]);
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
  marginTop: '6px',
  color: color.neutral[500],
});
