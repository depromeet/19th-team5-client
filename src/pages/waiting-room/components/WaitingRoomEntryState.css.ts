import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

export const card = style({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  maxWidth: `calc(100% - ${space[32]})`,
});
