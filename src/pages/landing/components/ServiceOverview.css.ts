import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  accent,
  mobile,
  sectionSpace,
  softBackground,
  tablet,
  threeColumns,
} from '../HomePage.css';

export const survey = style([
  softBackground,
  {
    paddingBlock: sectionSpace,
    '@media': { [tablet]: { paddingTop: '120px' } },
  },
]);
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
