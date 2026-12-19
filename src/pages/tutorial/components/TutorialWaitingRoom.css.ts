import { globalStyle, style } from '@vanilla-extract/css';
import * as peek from '@/pages/waiting-room/components/DocumentPeek.css';
import { space } from '@/styles/token';

export const timer = style({ alignSelf: 'center' });

export const micPreview = style({
  '@media': { '(max-width: 860px)': { display: 'none' } },
});

export const status = style({
  position: 'absolute',
  left: '50%',
  top: '104px',
  transform: 'translateX(-50%)',
  '@media': {
    '(min-width: 1600px)': { left: '44%' },
    '(max-width: 480px)': { transform: 'translateX(-50%) scale(0.82)' },
    '(max-height: 540px)': { top: '164px' },
  },
});

export const participants = style({
  position: 'absolute',
  left: 'clamp(24px, 5vw, 108px)',
  top: '104px',
  '@media': { '(max-width: 1180px)': { display: 'none' } },
});

export const document = style({
  position: 'absolute',
  right: 'clamp(16px, 4vw, 68px)',
  bottom: space[32],
  maxWidth: 'calc(100% - 32px)',
  '@media': { '(max-height: 700px)': { bottom: space[16] } },
});

globalStyle(`${document} aside.${peek.card}`, {
  '@media': {
    '(max-height: 700px)': {
      maxHeight: 'calc(100dvh - 320px)',
      padding: space[16],
      gap: space[8],
    },
    '(max-height: 540px)': {
      maxHeight: 'calc(100dvh - 176px)',
    },
  },
});

// 펼친 서류 카드 전체를 Highlight가 측정할 수 있도록 이 화면에서만 일반 흐름에 둔다.
globalStyle(
  `${document} section.${peek.peek}, ${document} aside.${peek.card}`,
  {
    position: 'static',
  },
);
globalStyle(`${document} section.${peek.peek}`, {
  width: 'auto',
  height: 'auto',
});
