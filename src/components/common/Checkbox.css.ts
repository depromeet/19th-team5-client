import { style } from '@vanilla-extract/css';
import { color, gradient } from '@/styles/token';

const focusRing = {
  outline: `2px solid ${color.primary[500]}`,
  outlineOffset: '2px',
};

export const overlayInput = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  opacity: 0,
  cursor: 'inherit',
});

export const root = style({
  position: 'relative',
  display: 'inline-flex',
  flexShrink: 0,
  cursor: 'pointer',
  selectors: {
    '&:has(:disabled)': { cursor: 'not-allowed' },
  },
});

export const box = style({
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '22px',
  height: '22px',
  border: `2px solid ${color.neutral[300]}`,
  borderRadius: '6px',
  color: color.neutral[0],
  selectors: {
    [`${overlayInput}:checked + &`]: {
      borderColor: 'transparent',
      // 테두리 아래까지 그라데이션을 채운다.
      background: `${gradient.button.primary} border-box`,
    },
    [`${overlayInput}:focus-visible + &`]: focusRing,
  },
});

export const checkIcon = style({
  display: 'none',
  selectors: {
    [`${overlayInput}:checked + ${box} &`]: { display: 'block' },
  },
});
