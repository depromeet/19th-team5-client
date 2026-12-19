import { globalStyle, style } from '@vanilla-extract/css';
import * as dock from '@/pages/waiting-room/components/LiveDock.css';
import { space } from '@/styles/token';

const narrow = '(max-width: 480px)';

export const compact = style({
  '@media': {
    [narrow]: { selectors: { 'div&': { gap: space[8], padding: space[8] } } },
  },
});

globalStyle(`${compact} .${dock.time}`, {
  '@media': { [narrow]: { padding: 0 } },
});
globalStyle(`${compact} .${dock.label}`, {
  '@media': { [narrow]: { display: 'none' } },
});
