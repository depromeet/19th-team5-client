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
  { borderRadius: radius[24], background: color.neutral[25] },
]);
export const scene = style(stage(stageWidth, stageHeight));

// Figma UI card: 아래에서 70px 올라오며 나타난다.
const cardEases = [ease.linear, ease.out, ease.linear];
export const card = style([
  {
    position: 'absolute',
    top: '53px',
    left: '41px',
    width: '304px',
    height: '302px',
    padding: space[24],
    borderRadius: radius[24],
    background: color.neutral[0],
    boxShadow: '0 8px 24px rgba(15, 23, 41, 0.06)',
  },
  playWhenVisible(
    track([0, 0.0333, 0.1167, 1], cardEases, [
      { opacity: 0 },
      { opacity: 0 },
      { opacity: 1 },
      { opacity: 1 },
    ]),
    track([0, 0.0333, 0.1667, 1], cardEases, [
      { translate: '0 70px' },
      { translate: '0 70px' },
      { translate: '0 0' },
      { translate: '0 0' },
    ]),
  ),
]);
export const question = style({
  ...typography.caption,
  display: 'flex',
  alignItems: 'center',
  color: color.neutral[500],
});
export const questionText = style({
  ...typography.bodyLStrong,
  marginTop: space[8],
});
export const keywordLabel = style({
  ...typography.caption,
  marginTop: space[16],
  color: color.neutral[500],
});
export const keywords = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  marginTop: space[8],
});
export const keyword = style({
  selectors: {
    'span&': {
      ...typography.caption,
      paddingInline: space[12],
    },
  },
});
export const receivedKeyword = style({
  selectors: {
    'span&': {
      width: '121px',
      height: '36px',
      background: color.primary[500],
      color: color.neutral[0],
    },
  },
});
export const otherKeyword = style({
  selectors: {
    'span&': {
      background: color.neutral[0],
      color: color.neutral[700],
      width: '103px',
      border: `1px solid ${color.neutral[100]}`,
    },
  },
});
export const answer = style({
  marginTop: space[16],
  padding: space[16],
  borderRadius: radius[16],
  background: color.neutral[25],
});
export const answerLabel = style({
  ...typography.caption,
  color: color.neutral[500],
});
export const answerLine = style({
  height: space[8],
  marginTop: space[8],
  borderRadius: radius.full,
  background: color.neutral[100],
});

// 카드 아래쪽은 무대 바닥으로 흐려진다.
export const fade = style({
  position: 'absolute',
  left: 0,
  bottom: 0,
  width: '384px',
  height: '96px',
  background: `linear-gradient(to bottom, transparent, ${color.neutral[25]})`,
});
