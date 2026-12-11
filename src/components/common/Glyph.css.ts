import { type RecipeVariants, recipe } from '@vanilla-extract/recipes';
import { color } from '@/styles/token';

// SVG 심볼은 이 값으로 채움과 선의 색상을 함께 바꾼다. gradient는 원본 그라데이션을 쓴다.
export const glyph = recipe({
  base: { flexShrink: 0, verticalAlign: 'middle' },
  variants: {
    color: {
      neutral: {
        vars: { '--glyph-paint': color.neutral[700] },
        fill: color.neutral[25],
      },
      gradient: {
        vars: { '--glyph-paint': 'initial' },
        fill: color.primary[50],
      },
      violet: {
        vars: { '--glyph-paint': color.periwinkle[500] },
        fill: color.periwinkle[100],
      },
      blue: { vars: { '--glyph-paint': color.sky[500] }, fill: color.sky[100] },
    },
  },
  defaultVariants: { color: 'neutral' },
});
export type GlyphVariants = NonNullable<RecipeVariants<typeof glyph>>;
