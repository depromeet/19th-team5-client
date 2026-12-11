import { style } from '@vanilla-extract/css';
import { dockShadow } from '@/pages/interview-room/components/Hud.css';
import { color, radius, space, typography } from '@/styles/token';

/** Figma(면접자 UT 수정안): 높이 72px, 모서리 24px. 시간 앞 빨간 점은 왼쪽에서 36px 들어온다. */
export const dock = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[16],
  padding: space[12],
  borderRadius: radius[24],
  background: color.neutral[0],
  boxShadow: dockShadow,
});

export const time = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[8],
  paddingInline: `${space[24]} ${space[8]}`,
  whiteSpace: 'nowrap',
});

export const dot = style({
  flexShrink: 0,
  width: space[8],
  height: space[8],
  borderRadius: radius.full,
  background: color.danger[500],
});

export const label = style({
  ...typography.bodyM,
  color: color.neutral[600],
});

export const clock = style({
  ...typography.bodyMStrong,
  color: color.neutral[900],
  fontVariantNumeric: 'tabular-nums',
});
