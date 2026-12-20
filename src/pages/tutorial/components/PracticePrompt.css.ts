import { globalStyle, style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

export const prompt = style({
  position: 'absolute',
  top: '41.3%',
  left: '50%',
  whiteSpace: 'nowrap',
  transform: 'translate(-50%, -50%)',
  '@media': { '(max-height: 360px)': { top: '39.5%' } },
});

export const seat = style([
  prompt,
  {
    '@media': {
      '(min-width: 1024px) and (min-height: 720px)': {
        left: '40.65%',
        top: '41.95%',
      },
    },
  },
]);

export const actions = style({
  display: 'grid',
  gap: space[64],
});
globalStyle(`${actions} kbd, ${prompt} kbd`, {
  lineHeight: '22px',
  minWidth: '56px',
});
// 3D 좌표가 들어오면 실제로 앉을 수 있는 내 자리 하나에만 붙인다.
export const otherSeat = style({
  selectors: { 'button&': { display: 'none' } },
  '@media': {
    '(min-width: 1024px) and (min-height: 720px)': {
      selectors: { [`${seat} button&`]: { display: 'inline-flex' } },
    },
  },
});
