import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';
import * as field from './TextField.css';

export const box = style([
  field.box,
  {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
    height: '120px',
  },
]);

export const textarea = style([
  field.input,
  {
    width: '100%',
    minHeight: 0,
    paddingTop: space[12],
    resize: 'none',
    selectors: { '&:last-child': { paddingBottom: space[12] } },
  },
]);

export const count = style([
  field.count,
  { alignSelf: 'flex-end', paddingBottom: space[12] },
]);
