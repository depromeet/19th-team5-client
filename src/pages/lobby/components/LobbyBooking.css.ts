import { globalStyle, style } from '@vanilla-extract/css';
import * as roles from '@/pages/reservation/RoleSelectionPage.css';
import { color, gradient, space, typography } from '@/styles/token';
export const dialog = style({
  selectors: {
    'dialog&': {
      width: 'min(1224px,94vw)',
      maxHeight: '88dvh',
      overflowY: 'auto',
      padding: 'clamp(18px,2.1vw,40px)',
      borderRadius: 24,
      background: `radial-gradient(40% 60% at 10% 10%, ${color.sky[50]}, white), radial-gradient(75% 90% at 50% 50%, ${color.periwinkle[50]}, white), white`,
      backgroundBlendMode: 'multiply',
      boxShadow: '0 0 24px rgb(0 0 0 / 8%)',
      '@media': { '(min-height: 920px)': { top: '42px' } },
      color: color.neutral[900],
    },
    'dialog&::backdrop': {
      background: 'linear-gradient(transparent 80px, rgb(25 40 57 / 18%) 80px)',
    },
  },
});
const desktop = '(min-width: 1100px) and (min-height: 900px)';
export const layout = style([
  roles.layout,
  {
    '@media': { [desktop]: { gridTemplateColumns: 'minmax(0, 1fr) 392px' } },
  },
]);
export const choices = style([roles.choices, { gap: space[16] }]);
export const heading = style({
  wordBreak: 'keep-all',
  textWrap: 'balance',
  '@media': { [desktop]: { selectors: { 'h2&': typography.h2 } } },
  display: 'flex',
  alignItems: 'center',
  gap: 12,
});
export const back = style({
  display: 'grid',
  placeItems: 'center',
  width: 32,
  height: 32,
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
    border: `1px solid ${color.neutral[200]}`,
    '@media': { [desktop]: { minHeight: 305, gap: space[24] } },
    selectors: {
      '&[aria-pressed=true]': {
        border: '2px solid transparent',
        boxShadow: 'none',
        background: `radial-gradient(60% 60% at 50% 95%, ${color.periwinkle[100]}b3, transparent) padding-box,
          radial-gradient(42% 70% at 88% 12%, ${color.primary[100]}e6, transparent) padding-box,
          radial-gradient(45% 75% at 12% 15%, ${color.sky[200]}d9, transparent) padding-box,
          linear-gradient(white,white) padding-box, ${gradient.stroke.selected} border-box`,
      },
    },
  },
]);
const compact = '(max-width: 480px)';
globalStyle(`${roleCard} ${roles.copy}`, {
  '@media': { [compact]: { display: 'contents' } },
});
export const name = style([
  roles.name,
  {
    '@media': { [desktop]: typography.h1 },
    selectors: {
      [`${roleCard}[aria-pressed=true] &`]: {
        background: gradient.surface.deepInk,
        backgroundClip: 'text',
        color: 'transparent',
      },
    },
  },
]);
export const hint = style([
  roles.hint,
  {
    background: color.periwinkle[50],
    color: color.primary[500],
    '@media': {
      [desktop]: typography.bodyMStrong,
      [compact]: { gridColumn: '1 / -1', ...typography.tag },
    },
    selectors: {
      [`${roleCard}[aria-pressed=true] &`]: {
        background: color.periwinkle[100],
      },
    },
  },
]);
export const portrait = style({
  width: 'clamp(72px, 11vw, 200px)',
  aspectRatio: '1',
  '@media': { [compact]: { gridArea: '1 / 2' } },
  objectFit: 'cover',
  borderRadius: '50%',
  selectors: { [`${roleCard}[aria-pressed=false] &`]: { opacity: 0.68 } },
});
export const description = style({
  ...typography.bodyM,
  display: 'block',
  marginTop: 8,
  '@media': {
    [desktop]: { ...typography.bodyL, marginTop: 2 },
    [compact]: typography.bodyS,
  },
});
export const summary = style({
  display: 'grid',
  gap: 12,
  padding: 'clamp(16px, 2vw, 32px)',
  borderRadius: 16,
  background: color.periwinkle[100],
});
globalStyle(`${summary} h3`, { ...typography.h3, margin: 0 });
globalStyle(`${summary} p`, {
  ...typography.bodyM,
  color: color.neutral[500],
  margin: '-8px 0 20px',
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
