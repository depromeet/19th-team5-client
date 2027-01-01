import { style } from '@vanilla-extract/css';
import { color, gradient, radius, space, typography } from '@/styles/token';
import { softBackground } from '../HomePage.css';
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
  { borderRadius: radius[24], background: color.neutral[25] },
]);
export const scene = style([
  stage(stageWidth, stageHeight),
  {
    '::after': {
      content: '""',
      position: 'absolute',
      inset: '0 0 0 333px',
      background: `linear-gradient(to right, ${color.neutral[100]}00 12.31%, ${color.neutral[25]})`,
      opacity: 0.61,
    },
  },
]);

export const card = style([
  softBackground,
  {
    position: 'absolute',
    top: '53px',
    left: '53px',
    width: `${stageWidth - 24}px`,
    height: '214px',
    padding: space[24],
    border: `1px solid ${color.neutral[25]}`,
    borderRadius: radius[16],
  },
]);
export const time = style({
  ...typography.h2,
  width: 'fit-content',
  backgroundImage: gradient.surface.deepInk,
  backgroundClip: 'text',
  color: 'transparent',
});
export const room = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginTop: space[12],
});
export const roomName = style({ ...typography.h3 });
export const seats = style({
  ...typography.bodySStrong,
  color: color.neutral[500],
});
export const seatsLeft = style({
  marginInlineStart: space[8],
  color: color.primary[500],
});
export const seatsTotal = style({
  ...typography.bodyS,
  lineHeight: '22px',
  color: color.neutral[300],
});

export const actions = style({
  position: 'relative',
  height: '56px',
  marginTop: space[20],
});

// Figma Button: 커서가 누르면 살짝 눌렸다가 사라진다.
export const bookButton = style([
  { position: 'absolute', inset: 0, opacity: 0 },
  playWhenVisible(
    track(
      [0, 0.2417, 0.275, 0.8833, 0.9333, 1],
      [ease.linear, ease.inOut, ease.inOut, ease.inOut, ease.linear],
      [1, 1, 0, 0, 1, 1].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.2083, 0.225, 0.2583, 1],
      [ease.linear, ease.inOut, ease.inOut, ease.linear],
      [1, 1, 0.96, 1, 1].map((scale) => ({ scale: String(scale) })),
    ),
  ),
]);

// Figma Button · 예약 후: 예약을 마친 뒤의 버튼. 처음에는 숨어 있다.
export const bookedButton = style([
  {
    position: 'absolute',
    inset: 0,
    selectors: {
      'button&': {
        background: color.neutral[100],
        color: color.neutral[500],
      },
    },
  },
  playWhenVisible(
    track(
      [0, 0.2417, 0.2833, 0.8833, 0.9333, 1],
      [ease.linear, ease.inOut, ease.standard, ease.inOut, ease.linear],
      [0, 0, 1, 1, 0, 0].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.2417, 0.3, 1],
      [ease.linear, ease.out, ease.linear],
      [0.97, 0.97, 1, 1].map((scale) => ({ scale: String(scale) })),
    ),
  ),
]);

// Figma Cursor: 오른쪽 아래에서 버튼으로 와서 누른 뒤 사라진다.
const cursorPath = [0, 0.0667, 0.2, 0.9832, 0.9833, 1];
export const cursor = style([
  {
    position: 'absolute',
    top: '220px',
    left: '262px',
    width: '22px',
    height: '26px',
    color: color.neutral[900],
    filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.2))',
  },
  playWhenVisible(
    track(
      [0, 0.05, 0.0833, 0.35, 0.4, 1],
      [ease.linear, ease.out, ease.standard, ease.in, ease.linear],
      [0, 0, 1, 1, 0, 0].map((opacity) => ({ opacity })),
    ),
    track(
      [0, 0.2083, 0.225, 0.25, 1],
      [ease.linear, ease.out, ease.out, ease.linear],
      [1, 1, 0.82, 1, 1].map((scale) => ({ scale: String(scale) })),
    ),
    track(
      cursorPath,
      [ease.linear, ease.inOut, ease.standard, ease.linear, ease.linear],
      [
        '140px 110px',
        '140px 110px',
        '0 0',
        '0 0',
        '140px 110px',
        '140px 110px',
      ].map((translate) => ({ translate })),
    ),
  ),
]);
