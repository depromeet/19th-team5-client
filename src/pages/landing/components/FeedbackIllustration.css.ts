import { globalStyle, style } from '@vanilla-extract/css';
import { color, fontWeight, radius, space, typography } from '@/styles/token';
import { ease, loopWhenVisible, track } from '../LandingMotion.css';

// 2배 크기 무대(1200×680) 기준 값이다.
export const title = style({
  ...typography.h1,
  position: 'absolute',
  top: '62px',
  left: '58px',
});

export const keywords = style({
  position: 'absolute',
  top: '204px',
  left: '66px',
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 356px)',
});
const keyword = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

/**
 * Figma Keyword·Line: 2초마다 키워드가 차례로 올라오며 커지고, 사이 선이 뒤따라 나타난다.
 * 무대가 2배라 이동 거리도 2배(16px → 32px)다.
 */
const keywordTimings = [
  [0.2, 0.35, 0.45, 0.425],
  [0.29, 0.44, 0.54, 0.515],
  [0.38, 0.53, 0.63, 0.605],
];
const revealEases = [ease.linear, ease.out, ease.linear];
export const keywordMotion = keywordTimings.map(
  ([start, shown, scaled, settled]) =>
    style([
      keyword,
      loopWhenVisible(
        '2s',
        track([0, start, shown, 1], revealEases, [
          { opacity: 0 },
          { opacity: 0 },
          { opacity: 1 },
          { opacity: 1 },
        ]),
        track(
          [0, start, scaled, 1],
          [ease.linear, ease.overshoot, ease.linear],
          [0.88, 0.88, 1, 1].map((scale) => ({ scale: String(scale) })),
        ),
        track([0, start, settled, 1], revealEases, [
          { translate: '0 32px' },
          { translate: '0 32px' },
          { translate: '0 0' },
          { translate: '0 0' },
        ]),
      ),
    ]),
);

const divider = style({
  position: 'absolute',
  top: space[4],
  width: '2px',
  height: '188px',
  background: color.neutral[50],
});
export const dividerMotion = [
  [356, 0.3, 0.45],
  [712, 0.39, 0.54],
].map(([left, start, shown]) =>
  style([
    divider,
    { left: `${left}px` },
    loopWhenVisible(
      '2s',
      track([0, start, shown, 1], revealEases, [
        { opacity: 0 },
        { opacity: 0 },
        { opacity: 1 },
        { opacity: 1 },
      ]),
    ),
  ]),
);
export const keywordTag = style({
  selectors: {
    'span&': {
      ...typography.bodyM,
      height: '34px',
      paddingInline: space[12],
      borderRadius: radius[8],
    },
  },
});
export const iconBox = style({
  display: 'grid',
  placeItems: 'center',
  width: '68px',
  height: '68px',
  marginTop: space[12],
  borderRadius: radius[16],
  background: color.primary[50],
});
export const iconBoxWeak = style([iconBox, { background: color.neutral[50] }]);
globalStyle(`${iconBox} svg, ${iconBoxWeak} svg`, {
  width: space[48],
  height: space[48],
});
export const keywordName = style({
  ...typography.h3,
  marginTop: space[12],
  color: color.neutral[900],
});
export const keywordNote = style({
  ...typography.bodyL,
  marginTop: space[8],
  color: color.neutral[500],
});

export const comment = style({
  position: 'absolute',
  top: '482px',
  left: '58px',
  width: '1084px',
  height: '156px',
  padding: `${space[24]} ${space[32]}`,
  borderRadius: '32px',
  background: color.neutral[25],
});
export const commentLabel = style({
  ...typography.bodyM,
  color: color.neutral[500],
});
export const commentText = style({
  ...typography.h2,
  fontWeight: fontWeight.regular,
  marginTop: space[8],
  color: color.neutral[700],
});
