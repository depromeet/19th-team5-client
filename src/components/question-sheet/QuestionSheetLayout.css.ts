import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

const mobile = '(max-width: 700px)';

export const columns = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 560fr) minmax(0, 640fr)',
  flex: 1,
  minHeight: 0,
  gap: space[24],
  '@media': {
    [mobile]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'minmax(540px, auto) minmax(540px, auto)',
      gap: space[16],
    },
  },
});

export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  flexShrink: 0,
  gap: space[8],
  paddingTop: space[24],
});

export const nextAvatar = style({
  width: space[32],
  height: space[32],
  backgroundSize: '101.36px 50.69px',
  backgroundPosition: '-4.66px -6px',
});
