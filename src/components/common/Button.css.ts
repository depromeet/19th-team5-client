import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

const ghost = { background: 'transparent', color: color.ink[500] };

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
        background: color.neutral[50],
        color: color.ink[200],
        boxShadow: 'none',
        borderColor: 'transparent',
        cursor: 'not-allowed',
      },
    },
  },
  variants: {
    variant: {
      primary: {
        background: `linear-gradient(90deg, ${color.violet[500]}, ${color.periwinkle[400]})`,
        color: color.neutral[0],
      },
      dark: { background: color.ink[800], color: color.neutral[0] },
      tinted: { background: color.violet[50], color: color.violet[600] },
      secondary: { background: color.neutral[50], color: color.ink[900] },
      danger: { background: color.rose[500], color: color.neutral[0] },
      outline: {
        background: color.neutral[0],
        color: color.ink[900],
        border: `1px solid ${color.ink[100]}`,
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
