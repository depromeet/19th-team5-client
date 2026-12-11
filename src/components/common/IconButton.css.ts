import { globalStyle } from '@vanilla-extract/css';
import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space } from '@/styles/token';

export const iconButton = recipe({
  base: {
    display: 'inline-grid',
    placeItems: 'center',
    flexShrink: 0,
    padding: 0,
    border: 0,
    borderRadius: radius[12],
    cursor: 'pointer',
    ':disabled': { color: color.neutral[300], cursor: 'not-allowed' },
  },
  variants: {
    variant: {
      ghost: { background: 'transparent', color: color.neutral[700] },
      filled: { background: color.neutral[100], color: color.neutral[800] },
    },
    size: {
      medium: { width: '44px', height: '44px', fontSize: space[20] },
      large: { width: space[48], height: space[48], fontSize: space[24] },
    },
  },
  defaultVariants: { variant: 'ghost', size: 'medium' },
});

globalStyle(
  `.${iconButton.classNames.base} > span, .${iconButton.classNames.base} svg`,
  {
    display: 'block',
    width: '1em',
    height: '1em',
  },
);

export type IconButtonVariants = NonNullable<RecipeVariants<typeof iconButton>>;
