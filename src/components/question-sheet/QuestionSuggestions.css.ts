import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
export const box = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[12],
  flexShrink: 0,
  padding: space[20],
  margin: space[32],
  marginTop: 0,
  border: `1px solid ${color.periwinkle[200]}`,
  borderRadius: radius[16],
  background: color.periwinkle[50],
  ...typography.bodyS,
});
export const header = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: space[8],
  marginBottom: space[4],
  color: color.neutral[900],
});
export const refresh = style({
  ...typography.bodyS,
  border: 0,
  padding: 0,
  color: color.neutral[400],
  background: 'transparent',
  textDecoration: 'underline',
  cursor: 'pointer',
});
export const item = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
  background: color.neutral[0],
  borderRadius: radius[12],
  padding: space[16],
});
export const copy = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: space[8],
  minWidth: 0,
});
globalStyle(`${copy} p`, {
  margin: 0,
  color: color.neutral[800],
  wordBreak: 'keep-all',
});
export const tag = style({
  ...typography.caption,
  fontSize: '12px',
  padding: `2px ${space[8]}`,
  borderRadius: radius[4],
  background: color.primary[50],
  color: color.primary[600],
});
export const adopt = style({
  selectors: {
    'button&': {
      padding: space[8],
      flexShrink: 0,
      color: color.primary[600],
      background: color.primary[50],
    },
  },
});
