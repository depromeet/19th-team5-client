import { style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';

/** Figma의 다이얼로그는 제목과 보조 문구를 가운데 정렬한다. */
export const centeredText = style({
  textAlign: 'center',
  translate: '0 1px',
  selectors: { 'p&': { lineHeight: '26px', color: color.neutral[500] } },
});

/** 두 버튼이 같은 폭으로 나란히 선다. */
export const actions = style({
  display: 'grid',
  gridAutoColumns: 'minmax(0, 1fr)',
  gridAutoFlow: 'column',
  gap: space[8],
});

export const earlyFinish = style({
  selectors: {
    'button&[aria-disabled=true]': {
      cursor: 'not-allowed',
      position: 'relative',
    },
    '&[aria-disabled=true]:is(:hover,:focus)::before': {
      content: 'attr(aria-description)',
      position: 'absolute',
      bottom: '100%',
      right: 0,
      background: color.neutral[900],
      color: color.neutral[0],
      borderRadius: space[8],
      padding: space[8],
      fontSize: '14px',
      whiteSpace: 'normal',
      width: 'max-content',
      maxWidth: 'min(260px,70vw)',
    },
  },
});
