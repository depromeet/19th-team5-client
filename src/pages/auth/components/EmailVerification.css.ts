import { globalStyle, style } from '@vanilla-extract/css';
import { box, helper } from '@/components/common/TextField.css';
import { color, space, typography } from '@/styles/token';

export const field = style({ position: 'relative' });
globalStyle(`${field} ${box}`, { paddingRight: 98 });
globalStyle(`${field} input[inputmode="numeric"]`, { paddingRight: 48 });
globalStyle(`${field} input[readonly]`, { color: color.neutral[500] });
globalStyle(`${field} [data-invalid] ${helper}`, { color: color.danger[500] });
globalStyle(`${field} div:not([data-invalid]) > ${helper}`, {
  color: color.neutral[500],
});
export const actions = style({
  position: 'absolute',
  top: 38,
  right: 9,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  ...typography.bodySStrong,
  color: color.primary[500],
  fontVariantNumeric: 'tabular-nums',
});
export const action = style({ minWidth: 73 });
export const sent = style({ color: color.primary[500] });
export const delayed = style({ display: 'block', paddingTop: space[4] });
globalStyle(`${delayed} a`, {
  ...typography.captionStrong,
  color: color.primary[500],
  textDecoration: 'none',
});
export const expired = style({ color: color.danger[500] });
