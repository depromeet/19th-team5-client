import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const item = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[12],
  padding: space[16],
  borderRadius: radius[12],
  background: color.neutral[25],
});

export const question = style({
  ...typography.bodyM,
  display: 'flex',
  gap: space[12],
  margin: 0,
  color: color.neutral[900],
  overflowWrap: 'anywhere',
});

export const number = style({
  ...typography.bodySStrong,
  flexShrink: 0,
  lineHeight: 'inherit',
  color: color.neutral[900],
});

export const details = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  margin: 0,
  paddingInlineStart: space[20],
});

export const detail = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
});

export const detailLabel = style({
  ...typography.caption,
  color: color.primary[600],
});

export const detailText = style({
  ...typography.bodyS,
  margin: 0,
  color: color.neutral[800],
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});
