import { style } from '@vanilla-extract/css';
import { color, radius, typography } from '@/styles/token';
export const content = style({
  minHeight: 'calc(100dvh - 80px)',
  display: 'grid',
  placeItems: 'center',
  padding: '24px 16px 80px',
});
export const card = style({
  width: 'min(100%, 512px)',
  display: 'flex',
  alignItems: 'center',
  flexDirection: 'column',
  background: color.neutral[0],
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[24],
  padding: 'clamp(32px, 6vw, 64px) 20px',
  textAlign: 'center',
  wordBreak: 'keep-all',
});
export const title = style({
  ...typography.h3,
  color: color.neutral[900],
  margin: '20px 0 8px',
});
export const description = style({
  ...typography.bodyM,
  color: color.neutral[600],
  margin: '0 0 32px',
});
