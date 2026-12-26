import { globalStyle, style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';
import * as peek from './DocumentPeek.css';
export const root = style({});
globalStyle(`${root} .${peek.iconBadge}`, {
  background: color.neutral[100],
  color: color.neutral[800],
});
globalStyle(`${root} aside${peek.card}`, {
  maxWidth: `min(360px, calc(100vw - 2 * ${space[16]}))`,
});
