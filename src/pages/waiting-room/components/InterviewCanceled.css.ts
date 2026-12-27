import { style } from '@vanilla-extract/css';

/** 종료 배경은 화면 자체가 그리므로 GNB를 추가로 어둡게 덮지 않는다. */
export const dialog = style({
  selectors: { '&::backdrop': { background: 'transparent' } },
});
export const lobbyLink = style({ textDecoration: 'none' });
