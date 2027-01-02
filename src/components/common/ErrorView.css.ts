import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const page = style({
  minHeight: '100dvh',
  display: 'flex',
  flexDirection: 'column',
  background: `linear-gradient(145deg, ${color.sky[100]}, ${color.neutral[0]} 48%, ${color.primary[100]})`,
});
export const logo = style({
  margin: '0 auto',
  display: 'flex',
  alignItems: 'center',
  width: 'min(1224px, calc(100% - 40px))',
  minHeight: space[80],
});
export const content = style({
  flex: 1,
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
export const code = style({ ...typography.display, color: color.primary[500] });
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

export const home = style({ textDecoration: 'none' });
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: space[8],
});
export const compact = style({
  background: color.neutral[0],
  borderRadius: radius[16],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexWrap: 'wrap',
  gap: space[12],
  padding: space[16],
  wordBreak: 'keep-all',
  ...typography.bodyM,
  color: color.neutral[800],
});
