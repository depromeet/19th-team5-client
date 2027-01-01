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

export const multiline = style({
  width: 'max-content',
  maxWidth: `calc(100vw - ${space[32]})`,
  textAlign: 'center',
  selectors: {
    'p&': { whiteSpace: 'normal', wordBreak: 'keep-all' },
  },
});

/** 복구 동작이 있는 토스트는 사용자가 선택할 때까지 화면에 둔다. */
export const withActions = style([
  multiline,
  {
    position: 'fixed',
    top: `calc(${space[80]} + ${space[24]})`,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 2,
    flexWrap: 'wrap',
    justifyContent: 'center',
    selectors: { 'p&': { minHeight: '50px', paddingBlock: space[8] } },
  },
]);
