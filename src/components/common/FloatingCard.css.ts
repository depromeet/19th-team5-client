import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { dialogShadow } from './Dialog.css';

export const card = style({
  ...typography.bodyM,
  display: 'flex',
  flexDirection: 'column',
  gap: space[16],
  width: '360px',
  maxWidth: '100%',
  minWidth: 0,
  padding: space[24],
  borderRadius: radius[24],
  background: color.neutral[0],
  color: color.neutral[900],
  boxShadow: dialogShadow,
});

export const body = style({
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  overflowWrap: 'anywhere',
});

export const bodyContent = style({ minHeight: '100px' });

export const footer = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: 'minmax(0, 1fr)',
  flexShrink: 0,
  gap: space[8],
  marginTop: 'auto',
});

globalStyle(`${footer} > button`, {
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
});

export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[16],
});

export const iconBadge = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: space[32],
  height: space[32],
});

export const label = style({
  ...typography.bodySStrong,
  flex: 1,
  minWidth: 0,
  margin: 0,
  color: color.neutral[600],
});

export const closeButton = style({
  selectors: {
    'button&': {
      width: space[32],
      height: space[32],
      margin: `-${space[8]}`,
      padding: 0,
      color: color.neutral[700],
    },
  },
});

export const title = style({
  ...typography.h3,
  margin: 0,
  color: color.neutral[900],
});

export const description = style({
  ...typography.bodyM,
  margin: 0,
  color: color.neutral[600],
  wordBreak: 'keep-all',
});

export const titleGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
});
