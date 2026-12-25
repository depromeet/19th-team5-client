import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

/** 카드는 접힌 버튼 자리에서 왼쪽 위로 펼친다. */
export const peek = style({
  position: 'relative',
  width: space[80],
  height: space[80],
});

/** 버튼 상자 기준 100%가 되지 않도록 FloatingCard의 최대 너비를 화면 기준으로 바꾼다. */
export const card = style({
  position: 'absolute',
  right: 0,
  bottom: 0,
  selectors: {
    'aside&': { maxWidth: `calc(100vw - 2 * ${space[16]})` },
  },
});

export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
});

export const iconBadge = style({
  borderRadius: radius[8],
  background: color.periwinkle[50],
  color: color.periwinkle[600],
});

export const previewBox = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  margin: 0,
  paddingBlock: space[12],
  paddingInline: space[16],
  borderRadius: radius[12],
  background: color.neutral[50],
  color: color.neutral[700],
});

export const resumeQuestion = style({
  ...typography.bodySStrong,
  margin: 0,
  color: color.neutral[700],
});

export const resumeAnswer = style({
  margin: 0,
  display: '-webkit-box',
  overflow: 'hidden',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

export const resumeCounts = style([previewBox, { gap: space[12] }]);
globalStyle(`${resumeCounts} > div`, {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: space[8],
});
globalStyle(`${resumeCounts} dd`, {
  ...typography.bodySStrong,
  margin: 0,
});

export const questionCounts = style({
  ...typography.bodyS,
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  margin: 0,
  borderRadius: radius[12],
  padding: space[16],
  background: color.sky[50],
  color: color.neutral[600],
});
globalStyle(`${questionCounts} > div`, {
  display: 'flex',
  justifyContent: 'space-between',
  gap: space[12],
});
globalStyle(`${questionCounts} dd`, {
  margin: 0,
  fontWeight: 'bold',
  color: color.sky[600],
});

export const notice = style({
  position: 'absolute',
  right: 0,
  bottom: `calc(100% + ${space[8]})`,
  width: 'max-content',
  maxWidth: 'calc(100vw - 32px)',
  zIndex: 1,
});
