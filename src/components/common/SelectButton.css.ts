import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

export const selectButton = recipe({
  base: {
    ...typography.bodyMStrong,
    minHeight: '46px',
    flexShrink: 0,
    padding: `0 ${space[20]}`,
    border: 0,
    borderRadius: radius[12],
    background: color.neutral[50],
    color: color.ink[900],
    cursor: 'pointer',
    ':focus-visible': { outlineOffset: '-2px' },
    ':disabled': { color: color.ink[200], cursor: 'not-allowed' },
  },
  variants: {
    tone: {
      sky: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.sky[50],
            color: color.sky[600],
          },
        },
      },
      violet: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.violet[50],
            color: color.violet[600],
          },
        },
      },
      solid: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.violet[500],
            color: color.neutral[0],
          },
        },
      },
    },
  },
  defaultVariants: { tone: 'violet' },
});

export type SelectButtonVariants = NonNullable<
  RecipeVariants<typeof selectButton>
>;
