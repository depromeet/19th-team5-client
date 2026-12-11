import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

const ghost = { background: 'transparent', color: color.neutral[500] };

export const button = recipe({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    margin: 0,
    border: 'none',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    selectors: {
      '&:disabled': {
        background: color.neutral[25],
        color: color.neutral[300],
        boxShadow: 'none',
        borderColor: 'transparent',
        cursor: 'not-allowed',
      },
    },
  },
  variants: {
    variant: {
      primary: {
        background: `linear-gradient(90deg, ${color.primary[500]}, ${color.periwinkle[500]})`,
        color: color.neutral[0],
      },
      dark: { background: color.neutral[800], color: color.neutral[0] },
      tinted: { background: color.primary[50], color: color.primary[600] },
      secondary: { background: color.neutral[25], color: color.neutral[900] },
      danger: { background: color.danger[500], color: color.neutral[0] },
      outline: {
        background: color.neutral[0],
        color: color.neutral[900],
        border: `1px solid ${color.neutral[100]}`,
      },
      ghost,
      text: ghost,
    },
    size: {
      large: {
        ...typography.bodyMStrong,
        minHeight: '56px',
        paddingBlock: 0,
        paddingInline: space[24],
        borderRadius: radius[16],
      },
      medium: {
        ...typography.bodySStrong,
        minHeight: '44px',
        paddingBlock: 0,
        paddingInline: space[16],
        borderRadius: radius[12],
      },
      small: {
        ...typography.bodySStrong,
        minHeight: space[32],
        paddingBlock: 0,
        paddingInline: space[12],
        borderRadius: radius[8],
      },
    },
    display: {
      inline: { display: 'inline-flex' },
      block: { display: 'flex', width: '100%' },
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'medium',
    display: 'inline',
  },
});

export type ButtonVariants = NonNullable<RecipeVariants<typeof button>>;
