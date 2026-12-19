import { style } from '@vanilla-extract/css';
import { color, radius, typography } from '@/styles/token';
import { stage, stageFrame } from '../LandingMotion.css';

// 면접 기록 일러스트는 Figma 카드(1200×680 @2x)를 1배 크기로 배치한다.
const width = 600;
const height = 340;

export const frame = style([
  stageFrame(width, height),
  {
    border: `1px solid ${color.neutral[100]}`,
    borderRadius: radius[24],
    background: color.neutral[0],
  },
]);
export const scene = style(stage(width, height));

export const question = style({
  ...typography.bodyMStrong,
  position: 'absolute',
  top: '28px',
  left: '29px',
  display: 'flex',
  alignItems: 'center',
  gap: '13px',
});
export const questionTag = style({
  selectors: {
    'span&': {
      ...typography.bodyS,
      height: '28px',
      paddingBlock: 0,
    },
  },
});

// 피드백 카드는 글자가 작아 2배 크기로 배치하고 절반으로 줄인다.
export const doubleScene = style(stage(width * 2, height * 2));
