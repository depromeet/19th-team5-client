import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

/** Figma(면접자 UT 수정안): 높이 50px, 모서리 18px, 완료 표시 22px 원 */
export const toast = style({
  ...typography.bodyM,
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[8],
  boxSizing: 'border-box',
  margin: 0,
  paddingBlock: '13px',
  paddingInline: space[16],
  borderRadius: '18px',
  background: color.neutral[700],
  color: color.neutral[0],
  whiteSpace: 'nowrap',
});

export const check = style({
  display: 'inline-grid',
  placeItems: 'center',
  flexShrink: 0,
  width: '22px',
  height: '22px',
  borderRadius: radius.full,
  background: color.primary[100],
  color: color.neutral[700],
});
