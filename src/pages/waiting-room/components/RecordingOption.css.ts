import { globalStyle, style } from '@vanilla-extract/css';
import { box, overlayInput } from '@/components/common/Checkbox.css';
import { color, space, typography } from '@/styles/token';

export const option = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  cursor: 'pointer',
});

export const checkbox = style({});

globalStyle(`${checkbox} ${overlayInput}:checked + ${box}`, {
  borderColor: color.primary[500],
  background: color.primary[500],
});

export const copy = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  wordBreak: 'keep-all',
});

export const label = style({
  ...typography.bodySStrong,
  color: color.neutral[900],
});

export const description = style({
  ...typography.caption,
  color: color.neutral[500],
});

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

export const centeredText = style({
  textAlign: 'center',
  wordBreak: 'keep-all',
});
