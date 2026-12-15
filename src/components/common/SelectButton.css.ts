import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

/**
 * 네모 선택 버튼. 바로 앞 형제 `input`의 상태로 Off · On · Disabled를 나타낸다.
 * tone은 선택됐을 때의 색이고, Off · Disabled는 tone과 상관없이 회색이다.
 */
export const selectButton = recipe({
  base: {
    ...typography.bodyMStrong,
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: `${space[12]} ${space[20]}`,
    borderRadius: radius[12],
    background: color.neutral[25],
    color: color.neutral[900],
    selectors: {
      'input:disabled + &': { color: color.neutral[300] },
      'input:focus-visible + &': {
        outline: `2px solid ${color.primary[500]}`,
        outlineOffset: '-2px',
      },
    },
  },
  variants: {
    tone: {
      sky: {
        selectors: {
          'input:checked:enabled + &': {
            background: color.sky[50],
            color: color.sky[700],
          },
        },
      },
      violet: {
        selectors: {
          'input:checked:enabled + &': {
            background: color.primary[50],
            color: color.primary[600],
          },
        },
      },
      solid: {
        selectors: {
          'input:checked:enabled + &': {
            background: color.primary[500],
            color: color.neutral[0],
          },
        },
      },
    },
  },
  defaultVariants: { tone: 'violet' },
});

export type SelectButtonTone = NonNullable<
  NonNullable<RecipeVariants<typeof selectButton>>['tone']
>;
