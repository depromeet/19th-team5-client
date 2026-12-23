import { globalStyle, style } from '@vanilla-extract/css';
import * as dock from '@/pages/waiting-room/components/LiveDock.css';
import { color, space } from '@/styles/token';

const narrow = '(max-width: 480px)';
export const root = style({
  position: 'relative',
  selectors: { 'div&': { paddingInline: `${space[24]} ${space[16]}` } },
  '@media': {
    [`${narrow}, (max-height: 360px)`]: {
      selectors: { 'div&': { gap: space[8], padding: space[8] } },
    },
  },
});
globalStyle(`${root} .${dock.time}`, {
  paddingInline: `${space[12]} 0`,
  marginRight: space[4],
  '@media': { [narrow]: { padding: 0, margin: 0 } },
});
globalStyle(`${root} .${dock.dot}`, { marginRight: '2px' });
globalStyle(`${root} .${dock.clock}`, { fontVariantNumeric: 'normal' });
globalStyle(`${root} .${dock.label}`, {
  minWidth: '60px',
  '@media': { [narrow]: { display: 'none' } },
});
globalStyle(`${root} [data-question] .${dock.label}`, { lineHeight: '26px' });
globalStyle(`${root} [data-question="1"] .${dock.clock}`, { minWidth: '31px' });
globalStyle(`${root} [data-question="2"] .${dock.clock}`, { minWidth: '33px' });

// 마이크 버튼 안에 발화 감지에 쓰는 파형을 한 번만 그린다.
export const wave = style({
  position: 'absolute',
  right: '28px',
  display: 'flex',
  color: color.neutral[0],
  pointerEvents: 'none',
  zIndex: 1,
  '@media': { [narrow]: { right: space[20] } },
});
globalStyle(`${wave}[data-speaking=false]`, { visibility: 'hidden' });
globalStyle(`${wave}[data-speaking=true] + button > svg`, {
  visibility: 'hidden',
});
