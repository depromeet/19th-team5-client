import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { dialog } from './RoomDialog.css';

export const waitingDialog = style([
  dialog,
  { WebkitFontSmoothing: 'antialiased' },
]);

// 대기 안내가 열릴 때 취소 버튼 대신 제목을 먼저 읽고, Tab으로 버튼에 접근한다.
globalStyle(`${waitingDialog} h2:focus`, { outline: 'none' });

// 시안의 글자 기준선에 맞춰 텍스트만 1px 내린다. 버튼은 세로 중앙 정렬이다.
globalStyle(`${waitingDialog} :is(h2, p)`, { transform: 'translateY(1px)' });
globalStyle(`${waitingDialog} button`, { paddingTop: '2px' });

export const rejoin = style({
  ...typography.bodyM,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
  flexWrap: 'wrap',
  paddingBlock: space[16],
  paddingInline: space[24],
  borderRadius: radius[12],
  background: color.neutral[25],
  color: color.neutral[500],
  '@media': {
    '(max-width: 400px)': {
      paddingInline: space[12],
      justifyContent: 'center',
    },
  },
});

export const clock = style({
  width: '75px',
  height: '36px',
  justifyContent: 'center',
});

export const actions = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(min-content, 136px) minmax(min-content, 1fr)',
});
