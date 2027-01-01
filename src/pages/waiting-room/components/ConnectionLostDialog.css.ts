import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const dialog = style({
  maxWidth: `calc(100vw - 2 * ${space[16]})`,
  top: 0,
  bottom: 0,
  height: 'fit-content',
  maxHeight: `calc(100dvh - 2 * ${space[16]})`,
  selectors: { '&::backdrop': { background: `${color.neutral[900]}66` } },
  '@media': {
    '(max-width: 600px)': {
      padding: space[24],
    },
  },
});

export const rejoin = style({
  ...typography.bodyM,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
  minHeight: '68px',
  margin: 0,
  paddingBlock: space[16],
  paddingInline: space[24],
  borderRadius: radius[12],
  background: color.neutral[25],
  color: color.neutral[600],
});

export const timer = style({
  selectors: {
    'div&': {
      width: '75px',
      justifyContent: 'center',
      paddingInline: space[8],
    },
  },
});

/** 주 버튼이 남은 폭을 채운다. (Figma: 136 + 392) */
export const leaveButton = style({
  selectors: {
    'button&': { flexShrink: 0, width: 'min(136px,45%)' },
  },
});

/** Figma의 다이얼로그는 제목과 보조 문구를 가운데 정렬한다. */
export const centeredText = style({
  textAlign: 'center',
  selectors: { 'p&': { lineHeight: '26px', color: color.neutral[500] } },
});
