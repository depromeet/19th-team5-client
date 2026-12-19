import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

export const root = style({
  position: 'relative',
  marginLeft: 'auto',
  WebkitTapHighlightColor: 'transparent',
});

const surface = {
  background: color.neutral[0],
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: radius[12],
};

export const trigger = style({
  ...surface,
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[8],
  paddingInline: space[16],
  minWidth: 119,
  height: 44,
  color: color.neutral[900],
  cursor: 'pointer',
  selectors: {
    '&[aria-expanded=true]': { minWidth: 123, borderColor: color.neutral[900] },
  },
});

export const list = style({
  ...surface,
  position: 'absolute',
  right: 0,
  top: `calc(100% + ${space[8]})`,
  zIndex: 1,
  display: 'grid',
  width: 200,
  padding: space[8],
  gap: space[4],
});

export const option = style({
  ...typography.bodyM,
  lineHeight: '26px',
  color: color.neutral[900],
  background: 'transparent',
  cursor: 'pointer',
  border: 0,
  borderRadius: radius[8],
  height: 50,
  paddingInline: space[16],
  textAlign: 'left',
  selectors: {
    '&[aria-selected=true], &:hover': { background: color.neutral[25] },
    '&:focus-visible': {
      outline: `2px solid ${color.periwinkle[600]}`,
      outlineOffset: -2,
    },
  },
});
