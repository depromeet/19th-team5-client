import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

export const avatar = style({
  width: space[40],
  height: space[40],
});

/** Figma: 1224px 중 왼쪽 1016px. 질문지 화면의 서류 칸보다 넓게 읽는다. */
export const panel = style({
  flex: 1,
  width: '100%',
  maxWidth: '1016px',
});
