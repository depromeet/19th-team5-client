import { style } from '@vanilla-extract/css';
import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

export const root = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'stretch',
  boxShadow: `inset 0 -1px 0 ${color.neutral[100]}`,
});

export const item = recipe({
  base: {
    position: 'relative',
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    minWidth: '44px',
    maxWidth: '200px',
    minHeight: '48px',
    paddingBlock: space[12],
    border: 0,
    background: 'transparent',
    cursor: 'pointer',
    '::after': {
      content: '""',
      position: 'absolute',
      insetInline: 0,
      bottom: 0,
      height: '3px',
      borderRadius: radius.full,
      background: color.primary[500],
      visibility: 'hidden',
    },
    selectors: {
      '&:focus-visible': {
        outline: `2px solid ${color.primary[500]}`,
        outlineOffset: '2px',
      },
    },
  },
  variants: {
    size: {
      large: { ...typography.title, paddingInline: space[24] },
      medium: {
        ...typography.bodyMStrong,
        paddingInline: space[16],
        '::after': { bottom: '-1px' },
      },
      small: {
        ...typography.bodySStrong,
        paddingInline: space[12],
        '::after': { height: '2px' },
      },
    },
    selected: {
      true: {
        color: color.primary[700],
        '::after': { visibility: 'visible' },
      },
      false: {
        color: color.neutral[500],
      },
    },
  },
  defaultVariants: {
    size: 'large',
    selected: false,
  },
});

export type TabsSize = NonNullable<
  NonNullable<RecipeVariants<typeof item>>['size']
>;

export const label = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
