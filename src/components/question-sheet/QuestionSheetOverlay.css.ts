import { style } from '@vanilla-extract/css';
import {
  documentDialog,
  gnbHeight,
} from '@/components/interview/DocumentOverlay.css';
import { color, space } from '@/styles/token';
import { mobile } from './QuestionSheetLayout.css';

export const overlay = style([
  documentDialog,
  {
    selectors: {
      'dialog&': {
        background: `radial-gradient(ellipse at top left, ${color.sky[200]}80, transparent 75%), radial-gradient(ellipse at bottom right, ${color.primary[50]}, transparent 65%), ${color.neutral[0]}`,
      },
    },
    '@media': {
      [mobile]: {
        selectors: {
          'dialog&[open]': { padding: `${space[24]} ${space[16]}` },
        },
      },
      '(max-width: 640px)': {
        vars: { [gnbHeight]: `calc(${space[80]} + ${space[20]})` },
      },
    },
  },
]);
