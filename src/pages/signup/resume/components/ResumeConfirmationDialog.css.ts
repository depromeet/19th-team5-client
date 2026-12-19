import { globalStyle, style } from '@vanilla-extract/css';
import { description } from '@/components/common/Dialog.css';
import { color, space } from '@/styles/token';

export const dialog = style({
  maxWidth: 'calc(100% - 32px)',
  textAlign: 'center',
  overflowWrap: 'anywhere',
  selectors: {
    'dialog&::backdrop': { background: color.neutral[900] },
    'dialog&': { boxShadow: '0 20px 56px rgba(14,26,46,.16)' },
  },
  '@media': {
    '(max-width: 520px)': { selectors: { 'dialog&': { padding: space[20] } } },
  },
});
globalStyle(`${dialog} ${description}`, {
  lineHeight: '26px',
  color: color.neutral[500],
});
globalStyle(`${dialog} button`, {
  '@media': { '(max-width: 520px)': { paddingInline: space[8] } },
});
