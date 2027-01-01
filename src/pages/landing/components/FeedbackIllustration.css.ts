import { globalStyle, style } from '@vanilla-extract/css';
import { tag } from '@/components/common/Tag.css';
import { color, fontWeight, radius, space, typography } from '@/styles/token';
import { ease, loopWhenVisible, track } from '../LandingMotion.css';

export const title = style({
  ...typography.h3,
  position: 'absolute',
  top: '29px',
  left: '29px',
});

export const keywords = style({
  position: 'absolute',
  top: '81px',
  left: '29px',
  width: '542px',
  height: '140.17px',
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 154.68px)',
  placeContent: 'center',
  gap: '23.7px',
});
const keyword = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

// 2초마다 키워드가 차례로 올라오며 커지고, 사이 선이 뒤따라 나타난다.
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
          { translate: '0 16px' },
          { translate: '0 16px' },
          { translate: '0 0' },
          { translate: '0 0' },
        ]),
      ),
    ]),
);

const divider = style({
  position: 'absolute',
  top: '22.67px',
  width: '0.72px',
  height: '94.82px',
  background: color.periwinkle[100],
});
export const dividerMotion = [
  [181.45, 0.3, 0.45],
  [359.83, 0.39, 0.54],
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
      ...typography.tag,
      fontSize: '8.62px',
      lineHeight: '11px',
      width: '43.82px',
      height: '17.75px',
      padding: 0,
      justifyContent: 'center',
      borderRadius: '5.75px',
    },
    [`&.${tag.classNames.variants.tone.good}`]: { background: '#6C7AE7' },
  },
});
export const iconBox = style({
  display: 'grid',
  placeItems: 'center',
  width: '34.48px',
  height: '34.48px',
  marginTop: '5.75px',
  borderRadius: '8.62px',
  background: color.periwinkle[100],
});
export const iconBoxWeak = style([iconBox, { background: color.neutral[100] }]);
globalStyle(`${iconBox} svg`, {
  width: '23px',
  height: '23px',
});
export const keywordName = style({
  fontWeight: fontWeight.semibold,
  fontSize: '12.93px',
  lineHeight: '21px',
  letterSpacing: '-0.003em',
  marginTop: '2.87px',
  color: '#141B5C',
});
export const keywordNote = style({
  fontWeight: fontWeight.regular,
  fontSize: '10.06px',
  lineHeight: '15px',
  marginTop: '2.87px',
  color: '#6F74A0',
});

export const comment = style({
  position: 'absolute',
  top: '241px',
  left: '29px',
  width: '542px',
  padding: space[16],
  borderRadius: radius[16],
  background: color.neutral[25],
});
export const commentLabel = style({
  ...typography.tag,
  color: color.neutral[500],
});
export const commentText = style({
  ...typography.bodyM,
  lineHeight: '26px',
  marginTop: space[4],
  color: color.neutral[700],
});
