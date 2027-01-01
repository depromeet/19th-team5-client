import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { ease, track } from '../LandingMotion.css';

export const guide = style({
  position: 'absolute',
  top: '77px',
  left: '29px',
  width: '542px',
  height: '144px',
  padding: space[16],
  borderRadius: radius[16],
  background: color.neutral[25],
});
export const guideLabel = style({
  ...typography.tag,
  color: color.neutral[500],
  selectors: { '& ~ &': { marginTop: space[20] } },
});
export const guideText = style({
  ...typography.bodyM,
  lineHeight: '26px',
  marginTop: space[4],
  color: color.neutral[700],
});

export const player = style({
  position: 'absolute',
  top: '241px',
  left: '29px',
  display: 'flex',
  alignItems: 'center',
  width: '542px',
  height: '72px',
  paddingInline: space[20],
  borderRadius: radius[16],
  background: color.periwinkle[50],
});
export const stopButton = style({
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  width: space[40],
  height: space[40],
  borderRadius: radius.full,
  background: color.neutral[0],
  '::after': {
    content: '""',
    width: '13.33px',
    height: '13.33px',
    borderRadius: '2px',
    background: color.neutral[800],
  },
});
export const progress = style({
  width: '274px',
  marginInlineStart: space[12],
  selectors: { 'div&': { height: space[4], background: color.primary[100] } },
});
globalStyle(`${progress} > div`, { background: color.primary[500] });
// Figma Track: 2초 동안 24px에서 274px까지 차오른다.
const fillTrack = track([0, 1], ease.linear, [
  { width: `${(24 / 274) * 100}%` },
  { width: '100%' },
]);
globalStyle(`[data-motion="on"] ${progress} > div`, {
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${fillTrack} 2s infinite both`,
    },
  },
});
export const time = style({
  ...typography.caption,
  width: '76px',
  marginInlineStart: space[12],
  color: color.neutral[500],
});
export const remove = style({
  ...typography.bodySStrong,
  marginInlineStart: space[24],
  color: color.neutral[500],
});
