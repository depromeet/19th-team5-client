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
      dark: { background: color.neutral[800], color: color.neutral[0] },
      gray: { background: color.neutral[25], color: color.neutral[700] },
      red: { background: color.danger[50], color: color.danger[500] },
      green: { background: color.success[50], color: color.success[500] },
      white: { background: color.neutral[0], color: color.neutral[700] },
      violet: { background: color.primary[50], color: color.primary[600] },
      sky: { background: color.sky[100], color: color.sky[700] },
      periwinkle: {
        background: color.periwinkle[100],
        color: color.periwinkle[700],
      },
      good: { background: color.periwinkle[600], color: color.neutral[0] },
      bad: { background: color.neutral[700], color: color.neutral[0] },
      outline: {
        background: color.neutral[0],
        color: color.neutral[700],
        boxShadow: `inset 0 0 0 1px ${color.neutral[100]}`,
      },
    },
  },
  defaultVariants: {
    tone: 'dark',
  },
});

export type TagVariants = NonNullable<RecipeVariants<typeof tag>>;
