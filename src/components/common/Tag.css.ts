import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, space, typography } from '@/styles/token';

export const tag = recipe({
  base: {
    ...typography.tag,
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    paddingBlock: space[4],
    paddingInline: space[8],
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  variants: {
    tone: {
      dark: { background: color.ink[800], color: color.neutral[0] },
      gray: { background: color.neutral[50], color: color.ink[700] },
      red: { background: color.rose[50], color: color.rose[500] },
      green: { background: color.mint[50], color: color.mint[500] },
      white: { background: color.neutral[0], color: color.ink[700] },
      violet: { background: color.violet[50], color: color.violet[600] },
      sky: { background: color.sky[100], color: color.sky[600] },
      periwinkle: {
        background: color.periwinkle[50],
        color: color.periwinkle[600],
      },
      good: { background: color.periwinkle[500], color: color.neutral[0] },
      bad: { background: color.ink[700], color: color.neutral[0] },
      outline: {
        background: color.neutral[0],
        color: color.ink[700],
        boxShadow: `inset 0 0 0 1px ${color.ink[100]}`,
      },
    },
  },
  defaultVariants: {
    tone: 'dark',
  },
});

export type TagVariants = NonNullable<RecipeVariants<typeof tag>>;
