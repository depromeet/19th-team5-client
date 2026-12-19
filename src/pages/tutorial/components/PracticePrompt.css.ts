import { style } from '@vanilla-extract/css';
import { space, typography } from '@/styles/token';

export const prompt = style({
  position: 'absolute',
  top: '42%',
  left: '50%',
  whiteSpace: 'nowrap',
  transform: 'translate(-50%, -50%)',
});

export const guide = style({
  position: 'absolute',
  bottom: space[24],
  left: '50%',
  transform: 'translateX(-50%)',
  maxWidth: 'calc(100% - 32px)',
  selectors: {
    'p&': {
      ...typography.bodyS,
      flexWrap: 'wrap',
      justifyContent: 'center',
      textAlign: 'center',
      whiteSpace: 'normal',
      wordBreak: 'keep-all',
    },
  },
});
