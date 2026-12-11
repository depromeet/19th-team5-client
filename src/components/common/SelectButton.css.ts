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
    background: color.neutral[25],
    color: color.neutral[900],
    cursor: 'pointer',
    ':focus-visible': { outlineOffset: '-2px' },
    ':disabled': { color: color.neutral[300], cursor: 'not-allowed' },
  },
  variants: {
    tone: {
      sky: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.sky[50],
            color: color.sky[700],
          },
        },
      },
      violet: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.primary[50],
            color: color.primary[600],
          },
        },
      },
      solid: {
        selectors: {
          '&[aria-pressed=true]:enabled': {
            background: color.primary[500],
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
