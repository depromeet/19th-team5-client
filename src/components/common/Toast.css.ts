import { style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

/** Figma DS/05 toast: 높이 50px, 모서리 18px, 체크 아이콘 24px */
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
  flexShrink: 0,
  color: color.primary[100],
});
