import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { stage, stageFrame } from '../LandingMotion.css';

// 면접 기록 일러스트의 기준 크기
const width = 600;
const height = 340;

export const frame = style([
  stageFrame(width, height),
  {
    boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
    borderRadius: radius[24],
    background: color.neutral[0],
  },
]);
export const scene = style(stage(width, height));

export const question = style({
  ...typography.bodyLStrong,
  position: 'absolute',
  top: '29px',
  left: '29px',
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
});
export const questionTag = style({
  selectors: {
    'span&': {
      ...typography.caption,
      width: '35px',
      height: '28px',
      paddingBlock: 0,
    },
  },
});
