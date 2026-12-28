import { style } from '@vanilla-extract/css';
import { color, space, typography } from '@/styles/token';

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
export const code = style({ ...typography.display, color: color.primary[500] });
export const home = style({ textDecoration: 'none' });
