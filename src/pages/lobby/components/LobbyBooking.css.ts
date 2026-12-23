import { globalStyle, style } from '@vanilla-extract/css';
import * as roles from '@/pages/reservation/RoleSelectionPage.css';
import { color, space, typography } from '@/styles/token';
export const dialog = style({
  selectors: {
    'dialog&': {
      width: 'min(1224px,94vw)',
      maxHeight: '88dvh',
      overflowY: 'auto',
      padding: 'clamp(18px,2.1vw,40px)',
      borderRadius: 24,
      background: 'linear-gradient(115deg,#f1f8fd,#f8f8ff 55%,#fcfcff)',
      color: color.neutral[900],
    },
    'dialog&::backdrop': { background: 'rgb(25 40 57 / 18%)' },
  },
});
export const heading = style({ display: 'flex', alignItems: 'center', gap: 8 });
export const back = style({
  display: 'grid',
  placeItems: 'center',
  width: 30,
  height: 38,
  padding: 0,
  color: 'inherit',
  border: 0,
  background: 'transparent',
  cursor: 'pointer',
});
export const roleCard = style([
  roles.card,
  {
    minHeight: 'clamp(156px,21vh,290px)',
    border: '1px solid #d5dbef',
    selectors: {
      '&[aria-pressed=true]': {
        background: 'linear-gradient(115deg,#e1f2fe,#fbfbff 60%,#eee9ff)',
      },
    },
  },
]);
export const portrait = style({
  width: 'clamp(72px,10vw,164px)',
  height: 'auto',
  borderRadius: '50%',
  selectors: { [`${roleCard}[aria-pressed=false] &`]: { opacity: 0.5 } },
});
export const description = style({
  ...typography.bodyM,
  display: 'block',
  marginTop: 8,
});
export const summary = style({
  display: 'grid',
  gap: 12,
  padding: space[24],
  borderRadius: 16,
  background: color.periwinkle[100],
});
globalStyle(`${summary} h3`, { ...typography.h3, margin: 0 });
globalStyle(`${summary} p`, {
  ...typography.bodyM,
  color: color.neutral[500],
  margin: '0 0 12px',
});

export const promptContent = style({ display: 'grid', gap: 24 });
export const preview = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'clamp(8px,4vw,32px)',
  background: color.neutral[25],
  padding: '24px 8px',
  borderRadius: 16,
  color: color.neutral[500],
});
globalStyle(`${preview} span`, {
  display: 'grid',
  justifyItems: 'center',
  gap: 8,
  fontSize: 14,
});
globalStyle(`${preview} img`, {
  width: 'min(96px,23vw)',
  aspectRatio: '1',
  borderRadius: '50%',
  background: 'white',
  objectFit: 'cover',
});
