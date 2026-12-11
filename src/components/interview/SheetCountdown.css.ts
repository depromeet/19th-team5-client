import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const badge = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  color: color.neutral[900],
  padding: space[4],
  paddingLeft: space[20],
  borderRadius: radius.full,
  background: color.neutral[0],
  border: `1px solid ${color.primary[200]}`,
  boxShadow: `-4px 2px 14px ${color.primary[500]}40`,
});

export const timer = style({
  background: `linear-gradient(90deg, ${color.primary[700]}, ${color.primary[500]})`,
});
