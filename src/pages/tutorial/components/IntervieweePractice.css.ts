import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const endHint = style({
  ...typography.bodySStrong,
  position: 'absolute',
  bottom: `calc(100% + ${space[12]})`,
  left: '50%',
  transform: 'translateX(-50%)',
  padding: `${space[8]} ${space[16]}`,
  background: color.neutral[800],
  color: color.neutral[0],
  borderRadius: radius.full,
  whiteSpace: 'nowrap',
});

export const card = style({
  position: 'absolute',
  top: '120px',
  left: '50%',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 1680px)': {
      selectors: { 'div&': { width: 'calc(100% - 704px)' } },
    },
    '(max-width: 1430px)': { top: '164px' },
    '(max-width: 1100px)': { selectors: { 'div&': { width: '100%' } } },
    '(max-height: 700px), (max-width: 640px)': {
      selectors: { 'div&': { padding: space[16] } },
    },
  },
});

export const question = style({
  display: 'block',
  color: color.primary[500],
  '@media': {
    '(max-width: 1500px)': { ...typography.h2 },
    '(max-height: 700px), (max-width: 640px)': { ...typography.h3 },
  },
});

export const tag = style({
  position: 'absolute',
  top: space[24],
  right: space[24],
  '@media': { '(max-width: 1200px)': { position: 'static' } },
});
