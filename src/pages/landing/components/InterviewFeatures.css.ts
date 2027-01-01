import { globalStyle, style } from '@vanilla-extract/css';
import { step } from '@/components/common/ProgressStepper.css';
import { color, space, typography } from '@/styles/token';
import {
  container,
  description,
  mobile,
  sectionTop,
  softBackground,
} from '../HomePage.css';

export const feature = style([
  softBackground,
  {
    paddingBlock: space[80],
    '@media': { [mobile]: { paddingBlock: `${sectionTop} ${space[48]}` } },
  },
]);
export const featureDetail = style([
  feature,
  { '@media': { '(min-width: 1272px)': { paddingBlock: sectionTop } } },
]);
export const featureGrid = style([
  container,
  {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 600fr) minmax(0, 560fr)',
    gap: 'clamp(24px, 5vw, 64px)',
    alignItems: 'center',
    '@media': {
      [mobile]: { gridTemplateColumns: '1fr' },
    },
  },
]);
// 같은 칸에 모든 문구의 높이를 확보해 줄 수가 바뀌어도 버튼이 움직이지 않는다.
export const copyGrid = style({ display: 'grid', maxWidth: '536px' });
export const copy = style({
  gridArea: '1 / 1',
  selectors: {
    '&[aria-hidden="true"]': { visibility: 'hidden' },
  },
});
export const indexLabel = style({
  ...typography.bodyLStrong,
  color: color.primary[500],
  marginBottom: space[16],
  selectors: {
    [`${featureDetail} &`]: { lineHeight: '25px', letterSpacing: '-0.002em' },
  },
});
export const featureDescription = style([
  description,
  { whiteSpace: 'pre-line' },
]);
export const controls = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  marginTop: space[32],
});
export const arrow = style({
  selectors: {
    'button&': {
      border: `1px solid ${color.neutral[100]}`,
      background: color.neutral[0],
      color: color.neutral[600],
    },
    'button&:hover': {
      borderColor: color.primary[500],
      color: color.primary[600],
    },
  },
});
export const progress = style({
  marginLeft: space[12],
  selectors: { 'div&': { gap: space[8] } },
});
globalStyle(`${progress} .${step.classNames.base}`, { height: '6px' });
globalStyle(`${progress} .${step.classNames.variants.current.false}`, {
  width: '6px',
});
