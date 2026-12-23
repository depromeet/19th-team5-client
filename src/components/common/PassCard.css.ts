import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const image = style({
  display: 'block',
  maxWidth: '100%',
  height: 'auto',
  // Figma 그림자 색 #0D1A2E에 가장 가까운 잉크 토큰을 쓴다.
  boxShadow: `0 10.4px 31.2px ${color.neutral[900]}1F`,
  selectors: {
    '&[data-pass-card$="-M"]': {
      boxShadow: `0 8px 24px ${color.neutral[900]}1F`,
    },
  },
});

export const placeholder = style({
  ...typography.bodyS,
  display: 'grid',
  placeContent: 'center',
  justifyItems: 'center',
  gap: space[8],
  padding: space[12],
  background: color.primary[800],
  color: color.neutral[0],
  textAlign: 'center',
  maxWidth: '100%',
});

globalStyle(`${placeholder} img`, {
  width: '64px',
  borderRadius: radius[12],
  background: color.neutral[0],
});
