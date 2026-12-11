import { style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

export const room = style({
  marginBlock: space[12],
});

export const scene = style({
  height: 'clamp(16rem, 48dvh, 40rem)',
  position: 'relative',
});

export const question = style({
  ...typography.bodySStrong,
  margin: 0,
  padding: space[16],
  background: color.neutral[900],
  color: color.neutral[0],
  overflowWrap: 'anywhere',
});
