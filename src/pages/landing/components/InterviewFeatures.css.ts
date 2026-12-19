import { style } from '@vanilla-extract/css';
import { color, fontSize, radius, space, typography } from '@/styles/token';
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
    paddingBlock: `${sectionTop} ${space[80]}`,
    '@media': { [mobile]: { paddingBlockEnd: space[48] } },
  },
]);
export const featureGrid = style([
  container,
  {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 600fr) minmax(0, 560fr)',
    gap: 'clamp(24px, 5vw, 64px)',
    alignItems: 'center',
    '@media': { [mobile]: { gridTemplateColumns: '1fr' } },
  },
]);
// 같은 칸에 모든 문구의 높이를 확보해 줄 수가 바뀌어도 버튼이 움직이지 않는다.
export const copyGrid = style({ display: 'grid' });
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
});
export const featureDescription = style([
  description,
  { whiteSpace: 'pre-line' },
]);
export const controls = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  marginTop: space[32],
});
export const arrow = style({
  selectors: {
    'button&': {
      fontSize: fontSize[16],
      borderRadius: radius.full,
      border: `1px solid ${color.neutral[200]}`,
      background: color.neutral[0],
      color: color.neutral[800],
    },
    'button&:hover': {
      borderColor: color.primary[500],
      color: color.primary[600],
    },
  },
});
export const progress = style({ marginLeft: space[8] });
