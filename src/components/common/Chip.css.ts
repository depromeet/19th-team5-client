import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color, radius, space, typography } from '@/styles/token';

/**
 * 필 모양 칩.
 * - neutral: 선택형. 바로 앞 형제 `input`이 체크되면 On(바이올렛 채움)으로 바뀐다.
 * - tint · sky: 켜고 끄지 않는 라벨형
 */
export const chip = recipe({
  base: {
    ...typography.bodySStrong,
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    height: '38px',
    paddingInline: space[16],
    borderRadius: radius.full,
    whiteSpace: 'nowrap',
  },
  variants: {
    tone: {
      neutral: {
        background: color.neutral[25],
        color: color.neutral[900],
        selectors: {
          'input:checked + &': {
            background: color.primary[500],
            color: color.neutral[0],
          },
          'input:disabled + &': { color: color.neutral[300] },
          'input:focus-visible + &': {
            outline: `2px solid ${color.primary[500]}`,
            outlineOffset: '2px',
          },
        },
      },
      tint: { background: color.primary[50], color: color.primary[600] },
      sky: { background: color.sky[50], color: color.sky[700] },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type ChipTone = NonNullable<
  NonNullable<RecipeVariants<typeof chip>>['tone']
>;
