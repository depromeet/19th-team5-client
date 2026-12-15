import { style, styleVariants } from '@vanilla-extract/css';
import { color, gradient, radius, space, typography } from '@/styles/token';

/**
 * 화면 우측 하단에 접혀 있는 플로팅 버튼. 누르면 FloatingCard로 펼친다.
 * 위치는 쓰는 쪽이 className으로 정하도록 position을 비워 둔다.
 */
export const button = style({
  display: 'inline-grid',
  placeItems: 'center',
  flexShrink: 0,
  width: space[80],
  height: space[80],
  padding: 0,
  border: 0,
  borderRadius: '18px',
  color: color.neutral[0],
  boxShadow: '0 8px 28px rgb(13 23 41 / 16%)',
  cursor: 'pointer',
  selectors: {
    '&[hidden]': { display: 'none' },
  },
});

export const tone = styleVariants({
  primary: { background: gradient.button.primary },
  interviewer: { background: gradient.badge.interviewer },
  interviewee: { background: gradient.badge.interviewee },
});

/** 배지의 기준 상자. 버튼의 position과 상관없이 배지가 버튼 모서리에 붙는다. */
export const face = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  height: '100%',
});

const badgeBase = style({
  position: 'absolute',
  boxSizing: 'border-box',
  border: `2px solid ${color.neutral[0]}`,
  borderRadius: radius.full,
  background: color.danger[500],
  transform: 'translate(-50%, -50%)',
  pointerEvents: 'none',
});

/** 점의 중심은 버튼 오른쪽 위 모서리에서 5px 안쪽에 둔다. */
export const dot = style([
  badgeBase,
  {
    top: '5px',
    left: 'calc(100% - 5px)',
    width: space[20],
    height: space[20],
  },
]);

/** 글자가 든 배지는 버튼 오른쪽 위에 걸치고, 글자 길이에 따라 좌우로 늘어난다. */
export const label = style([
  badgeBase,
  {
    ...typography.bodyMStrong,
    top: '1px',
    left: 'calc(100% - 8px)',
    paddingBlock: space[4],
    paddingInline: space[8],
    color: color.neutral[0],
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
]);
