import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
export const actions = style({
  marginInlineStart: 'auto',
  display: 'flex',
  gap: space[8],
});
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '290px',
  background: color.neutral[25],
  gap: space[12],
});
export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
});
/** 질문 문구. 튜토리얼의 면접관 연습은 같은 모양을 입력창에 쓴다. */
export const question = style({
  ...typography.bodyLStrong,
  flex: 1,
  minWidth: 0,
  margin: 0,
  resize: 'none',
  color: color.neutral[900],
  border: 0,
  background: 'transparent',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});
export const intent = style({
  ...typography.bodyS,
  margin: 0,
  color: color.neutral[600],
});
export const dock = style({
  marginTop: 'auto',
  alignSelf: 'center',
  maxWidth: '100%',
});
export const history = style({
  maxHeight: '160px',
  overflowY: 'auto',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});

export const header = style({});
globalStyle(`${header} fieldset button`, {
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: `inset 0 0 0 1px ${color.neutral[200]}`,
});
globalStyle(`${header} fieldset button[aria-pressed=true]:enabled`, {
  background: color.neutral[900],
  color: color.neutral[0],
  boxShadow: 'none',
});
export const sendButton = style({
  selectors: {
    'button&:enabled': {
      background: color.neutral[800],
      color: color.neutral[0],
    },
  },
});
