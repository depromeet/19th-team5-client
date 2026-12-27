import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { color, fontWeight, radius, space, typography } from '@/styles/token';
import { hudShadow } from './Hud.css';

export const card = recipe({
  base: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: space[8],
    boxSizing: 'border-box',
    width: 'max-content',
    maxWidth: `calc(100% - ${space[48]})`,
    paddingInline: space[32],
    borderRadius: radius[24],
    background: color.neutral[0],
    boxShadow: hudShadow,
    textAlign: 'center',
  },
  variants: {
    variant: {
      notice: { paddingBlock: space[20] },
      question: { width: '1016px', paddingBlock: space[24] },
    },
    /** Figma(면접자 면접실): 다른 면접자에게 온 질문은 카드 바탕을 흐리게 깐다. */
    tone: {
      default: {},
      highlight: {},
      dimmed: { background: color.neutral[25] },
    },
  },
  defaultVariants: { tone: 'default' },
});

export const caption = recipe({
  base: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[8],
    margin: 0,
    color: color.neutral[500],
  },
  variants: {
    size: {
      small: typography.captionStrong,
      /** Figma(면접자 UT 수정안): 질문 카드 위 한 줄은 16px Medium(500) */
      medium: { ...typography.bodyM, fontWeight: fontWeight.medium },
      /** Figma(면접자 면접실): 20px SemiBold, neutral 700. 질문과는 16px 띄운다. */
      large: {
        ...typography.title,
        color: color.neutral[700],
        marginBottom: space[8],
      },
    },
  },
  defaultVariants: { size: 'small' },
});

export const separator = style({ color: color.neutral[300] });

export const title = recipe({
  base: {
    margin: 0,
    color: color.neutral[900],
    wordBreak: 'keep-all',
  },
  variants: {
    variant: {
      notice: typography.h3,
      question: typography.h1,
    },
    /** highlight: 나에게 온 질문은 보라색, dimmed: 다른 면접자에게 온 질문은 흐린 회색 */
    tone: {
      default: {},
      highlight: { color: color.primary[500] },
      dimmed: { color: color.neutral[300] },
    },
  },
  defaultVariants: { tone: 'default' },
});
