import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  accent,
  mobile,
  sectionPadding,
  softBackground,
  tablet,
  threeColumns,
} from '../HomePage.css';
import { ease, playWhenVisible, track } from '../LandingMotion.css';

export const survey = style([softBackground, { paddingBlock: sectionPadding }]);
export const surveySource = style({
  ...typography.bodyL,
  color: color.neutral[400],
  marginTop: space[16],
  '@media': { [mobile]: { ...typography.bodyS } },
});
export const surveyGrid = style([threeColumns, { marginTop: space[48] }]);
export const surveyCard = style({
  display: 'flex',
  flexDirection: 'column',
  padding: 'clamp(16px, 2.6vw, 32px)',
  border: `1px solid ${color.sky[100]}`,
  borderRadius: radius[24],
  background: color.neutral[0],
  boxShadow: `0 0 20px ${color.primary[50]}`,
  gap: space[8],
  ...typography.bodyLStrong,
  '@media': { [tablet]: { ...typography.bodyMStrong } },
});
export const surveyQuestion = style({
  fontWeight: typography.bodyL.fontWeight,
  color: color.neutral[500],
  flexGrow: 1,
  marginBottom: 'clamp(20px, 5vw, 56px)',
});
export const surveyValue = style({
  ...typography.display,
  display: 'flex',
  gap: space[4],
  alignItems: 'baseline',
  fontSize: 'clamp(48px, 6.5vw, 80px)',
  lineHeight: 1,
  letterSpacing: '-0.02em',
});
export const percent = style([accent, { fontSize: '0.5em' }]);

// Figma Stat/33.3%·42%·52.6%: 0.15초 간격으로 아래에서 40px 올라오며 나타난다.
const cardTimings = [
  [0.0333, 0.1167, 0.15],
  [0.0583, 0.1417, 0.175],
  [0.0833, 0.1667, 0.2],
];
const cardEases = [ease.linear, ease.out, ease.linear];
export const surveyCardMotion = cardTimings.map(([start, shown, settled]) =>
  style(
    playWhenVisible(
      track([0, start, shown, 1], cardEases, [
        { opacity: 0 },
        { opacity: 0 },
        { opacity: 1 },
        { opacity: 1 },
      ]),
      track([0, start, settled, 1], cardEases, [
        { translate: '0 40px' },
        { translate: '0 40px' },
        { translate: '0 0' },
        { translate: '0 0' },
      ]),
    ),
  ),
);
