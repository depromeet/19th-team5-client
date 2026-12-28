import { style } from '@vanilla-extract/css';
import { space, typography } from '@/styles/token';

export const dialog = style({
  wordBreak: 'keep-all',
  textWrap: 'balance',
  '@media': { '(max-width: 480px)': { padding: space[24] } },
});
export const title = style({
  '@media': { '(max-width: 480px)': { ...typography.title } },
});
