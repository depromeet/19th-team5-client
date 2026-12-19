import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  ease,
  playWhenVisible,
  stage,
  stageFrame,
  track,
} from '../LandingMotion.css';
import { stageHeight, stageWidth } from './stepStage';

export const frame = style([
  stageFrame(stageWidth, stageHeight),
  { borderRadius: radius[24], background: color.neutral[100] },
]);
export const scene = style(stage(stageWidth, stageHeight));

const centered = {
  position: 'absolute',
  left: 0,
  right: 0,
  width: 'fit-content',
  marginInline: 'auto',
} as const;

export const roomStatus = style({
  ...centered,
  ...typography.bodyM,
  top: '64px',
  display: 'flex',
  alignItems: 'center',
  height: '42px',
  paddingInline: space[20],
  borderRadius: radius.full,
  background: color.neutral[900],
  color: color.neutral[0],
});
export const liveDot = style({
  width: '6px',
  height: '6px',
  marginInlineEnd: space[8],
  borderRadius: radius.full,
  background: color.success[500],
});

const seatSize = 80;
const seatGlow = `0 0 13.2px 0 ${color.primary[200]}`;
export const seat = style({
  position: 'absolute',
  top: `${172.5 - seatSize / 2}px`,
  selectors: {
    // Avatar 기본 크기(48px)와 배경보다 앞서도록 요소 선택자를 붙인다.
    'span&': {
      width: `${seatSize}px`,
      height: `${seatSize}px`,
      background: color.neutral[0],
      boxShadow: seatGlow,
    },
  },
});

// Figma Seat: 네 번째 자리가 들어올 공간을 만들려고 왼쪽으로 38px 비켜선다.
export const seatShift = style([
  { translate: '38px 0' },
  playWhenVisible(
    track(
      [0, 0.1, 0.1917, 0.85, 0.9417, 1],
      [ease.linear, ease.inOut, ease.standard, ease.inOut, ease.linear],
      ['38px 0', '38px 0', '0 0', '0 0', '38px 0', '38px 0'].map(
        (translate) => ({ translate }),
      ),
    ),
  ),
]);

const ring = `0 0 0 0 ${color.primary[400]}00`;
// Figma Seat 4 (입장): 커지며 나타나고 한 번 빛난다.
export const enteringSeat = style([
  { opacity: 0, scale: '0.3' },
  playWhenVisible(
    track(
      [0, 0.1167, 0.15, 0.85, 0.9083, 1],
      [ease.linear, ease.out, ease.standard, ease.in, ease.linear],
      [0, 0, 1, 1, 0, 0].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.1167, 0.175, 0.2167, 0.85, 0.9083, 1],
      [ease.linear, ease.out, ease.inOut, ease.standard, ease.in, ease.linear],
      [0.3, 0.3, 1.08, 1, 1, 0.6, 0.6].map((scale) => ({
        scale: String(scale),
      })),
    ),
    track(
      [0, 0.1417, 0.1833, 0.3167, 1],
      [ease.linear, ease.out, ease.inOut, ease.linear],
      [ring, ring, `0 0 14px 2px ${color.primary[400]}4D`, ring, ring].map(
        (shadow) => ({ boxShadow: `${shadow}, ${seatGlow}` }),
      ),
    ),
  ),
]);

// Figma Glow blob: 네 번째 자리가 들어올 때 뒤에서 퍼지는 빛
export const glow = style([
  {
    position: 'absolute',
    top: `${172.5 - 60}px`,
    left: `${297 - 60}px`,
    width: '120px',
    height: '120px',
    borderRadius: radius.full,
    background: `radial-gradient(closest-side, ${color.primary[400]}, transparent)`,
    opacity: 0,
    scale: '0.8',
  },
  playWhenVisible(
    track(
      [0, 0.1333, 0.175, 0.3167, 1],
      [ease.linear, ease.out, ease.inOut, ease.linear],
      [0, 0, 0.28, 0, 0].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.1333, 0.3167, 1],
      [ease.linear, ease.out, ease.linear],
      [0.8, 0.8, 1.4, 1.4].map((scale) => ({ scale: String(scale) })),
    ),
  ),
]);

const readyPill = style({
  ...centered,
  ...typography.bodyS,
  top: '236px',
  display: 'flex',
  alignItems: 'center',
  height: '36px',
  paddingInline: space[16],
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: `0 8px 20px ${color.neutral[900]}14`,
});

// Figma Pill · 3/4 준비 완료 → 4/4 준비 완료
export const waitingPill = style([
  readyPill,
  playWhenVisible(
    track(
      [0, 0.1917, 0.2167, 0.8833, 0.9333, 1],
      [ease.linear, ease.in, ease.standard, ease.out, ease.linear],
      [1, 1, 0, 0, 1, 1].map((opacity) => ({ opacity })),
    ),
  ),
]);
export const readyPillDone = style([
  readyPill,
  { opacity: 0, scale: '0.9' },
  playWhenVisible(
    track(
      [0, 0.2, 0.2333, 0.8667, 0.9, 1],
      [ease.linear, ease.out, ease.standard, ease.in, ease.linear],
      [0, 0, 1, 1, 0, 0].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.2, 0.25, 1],
      [ease.linear, ease.overshoot, ease.linear],
      [0.9, 0.9, 1, 1].map((scale) => ({ scale: String(scale) })),
    ),
  ),
]);
