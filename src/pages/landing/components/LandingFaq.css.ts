import { globalStyle, style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import {
  container,
  mobile,
  sectionPadding,
  softBackground,
  title,
} from '../HomePage.css';

export const faq = style([container, { paddingBlock: sectionPadding }]);
globalStyle(`${faq} [role="tablist"]`, {
  '@media': {
    '(min-width: 641px)': {
      display: 'grid',
      gridTemplateColumns: '139px 122px 156px',
      width: 'max-content',
    },
  },
});
export const faqTitle = style([
  title,
  {
    textAlign: 'center',
    marginBottom: space[48],
    '@media': { [mobile]: { marginBottom: space[24] } },
  },
]);
export const questions = style({
  marginTop: space[48],
  '@media': { [mobile]: { marginTop: space[20] } },
});
export const question = style([
  softBackground,
  {
    position: 'relative',
    borderRadius: radius[16],
    selectors: {
      '&:not([open])': {
        background: 'none',
        borderRadius: 0,
        borderBottom: `1px solid ${color.neutral[100]}`,
      },
      '&:has(+ details[open])': {
        borderBottomColor: 'transparent',
      },
    },
  },
]);
export const summary = style({
  ...typography.title,
  cursor: 'pointer',
  padding: `${space[32]} ${space[64]} ${space[32]} ${space[24]}`,
  listStyleType: 'none',
  color: color.neutral[900],
  selectors: {
    [`${question}[open] &`]: {
      color: color.primary[600],
      paddingBottom: space[16],
    },
  },
  ':hover': { color: color.primary[600] },
  '@media': {
    [mobile]: {
      ...typography.bodyMStrong,
      padding: `${space[20]} ${space[40]} ${space[20]} ${space[12]}`,
    },
  },
});
globalStyle(`${summary}::-webkit-details-marker`, { display: 'none' });
export const chevron = style({
  position: 'absolute',
  top: '50%',
  right: space[24],
  transform: 'translateY(-50%) rotate(-90deg)',
  color: color.neutral[300],
  selectors: {
    [`${question}[open] &`]: {
      transform: 'translateY(-50%) rotate(90deg)',
      color: color.neutral[900],
    },
  },
  '@media': { [mobile]: { right: space[8] } },
});
export const answer = style({
  ...typography.bodyL,
  padding: `0 ${space[64]} ${space[32]} ${space[24]}`,
  whiteSpace: 'pre-line',
  color: color.neutral[500],
  '@media': {
    [mobile]: {
      ...typography.bodyS,
      padding: `0 ${space[40]} ${space[20]} ${space[12]}`,
    },
  },
});
