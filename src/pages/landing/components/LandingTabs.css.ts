import { globalStyle, style } from '@vanilla-extract/css';
import { space, typography } from '@/styles/token';
import { mobile } from '../HomePage.css';

export const tabs = style({
  gap: space[8],
  selectors: { '&[role="tablist"]': { boxShadow: 'none' } },
  '@media': { [mobile]: { gap: 0 } },
});
globalStyle(`${tabs} [role="tab"]`, {
  '@media': {
    [mobile]: {
      ...typography.bodySStrong,
      paddingInline: space[8],
      flex: '1 1 auto',
    },
  },
});
