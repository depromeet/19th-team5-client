import { style } from '@vanilla-extract/css';
import { color, radius, space } from '@/styles/token';
import { mobile } from '../HomePage.css';
import {
  ease,
  playWhenVisible,
  stage,
  stageFrame,
  track,
} from '../LandingMotion.css';

const width = 560;
const height = 440;
const quarters = [0, 0.25, 0.5, 0.75, 1];

export const frame = style([
  stageFrame(width, height),
  {
    '@media': {
      [mobile]: { marginInlineEnd: space[32] },
    },
  },
]);
export const scene = style(stage(width, height));

// Figma Ellipse 2: 출입증 뒤에서 떠다니며 밝아졌다 흐려지는 빛
export const glow = style([
  {
    position: 'absolute',
    top: '-11px',
    left: '61px',
    width: '442px',
    height: '442px',
    borderRadius: radius.full,
    background: `radial-gradient(50% 50% at 50% 50%, ${color.primary[100]} 0%, ${color.neutral[0]} 100%)`,
  },
  playWhenVisible(
    track(
      quarters,
      ease.inOut,
      [0.45, 1, 0.45, 1, 0.45].map((opacity) => ({ opacity })),
    ),
    track(
      quarters,
      ease.inOut,
      [0.92, 1.08, 0.92, 1.08, 0.92].map((scale) => ({ scale: String(scale) })),
    ),
    track(
      quarters,
      ease.inOut,
      ['0 0', '-18px 12px', '0 0', '14px -10px', '0 0'].map((translate) => ({
        translate,
      })),
    ),
  ),
]);

// Figma 출입증: 기본 기울기는 transform에 두고, 둥둥 뜨는 이동과 흔들림을 얹는다.
const card = { position: 'absolute', transformOrigin: '50% 50%' } as const;
export const visitorCard = style([
  card,
  { top: '81.15px', left: '42.54px', transform: 'rotate(8deg)' },
  playWhenVisible(
    track(
      quarters,
      ease.inOut,
      ['0deg', '-1.5deg', '0deg', '-1.5deg', '0deg'].map((rotate) => ({
        rotate,
      })),
    ),
    track(
      quarters,
      ease.inOut,
      [0, -12, 0, -12, 0].map((y) => ({ translate: `0 ${y}px` })),
    ),
  ),
]);
export const employeeCard = style([
  card,
  {
    // 빌드에서 정적 translate가 회전에 합쳐지지 않도록 첫 프레임을 기준점으로 둔다.
    top: '57.29px',
    left: '279.81px',
    transform: 'rotate(-7deg)',
  },
  playWhenVisible(
    track(
      quarters,
      ease.inOut,
      ['0deg', '1.5deg', '0deg', '1.5deg', '0deg'].map((rotate) => ({
        rotate,
      })),
    ),
    track(
      quarters,
      ease.inOut,
      [0, 10, 0, 10, 0].map((y) => ({ translate: `0 ${y}px` })),
    ),
  ),
]);
