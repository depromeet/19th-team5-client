import { globalStyle, style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import { color, radius, space, typography } from '@/styles/token';

const narrow = '(max-width: 800px)';
const compactScene =
  '(min-width: 801px) and (max-width: 1120px), (max-width: 450px)';

export const layout = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0,600fr) minmax(0,496fr)',
  gap: 'clamp(32px,calc((100vw - 1000px) * .38),128px)',
  minHeight: 'clamp(620px,calc(100svh - 160px),760px)',
  '@media': {
    [narrow]: {
      gridTemplateColumns: 'minmax(0,1fr)',
      gap: space[24],
    },
  },
});
export const scene = style({
  position: 'relative',
  overflow: 'hidden',
  minWidth: 0,
  background:
    'radial-gradient(50% 50%, #D1DEFF, rgba(235,240,255,.55) 60%, transparent)',
  '@media': { [narrow]: { height: 'clamp(300px,52svh,480px)' } },
});
const ring = {
  position: 'absolute',
  borderRadius: '50%',
  border: `1px solid ${color.periwinkle[200]}`,
} as const;
export const rings = style({
  ...ring,
  inset: '52.63% 3.33% auto',
  transform: 'translateY(-50%)',
  aspectRatio: '1',
  borderColor: `${color.periwinkle[200]}80`,
  '::before': { ...ring, content: '""', inset: '12.5%', opacity: 0.7 },
  '::after': { ...ring, content: '""', inset: '25%' },
});
const bubble = style({
  ...typography.bodySStrong,
  position: 'absolute',
  pointerEvents: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  height: 44,
  paddingInline: space[16],
  borderRadius: radius.full,
  boxShadow: '0 4px 16px rgba(13,23,41,.08)',
  '@media': {
    [narrow]: { ...typography.tag, height: space[32], paddingInline: space[8] },
  },
});
export const ticketLabel = style([
  bubble,
  {
    top: '33.55%',
    left: '3.33%',
    background: color.neutral[0],
    '@media': { [compactScene]: { left: 0, top: '12%' } },
  },
]);
export const levelLabel = style([
  bubble,
  {
    top: '61.84%',
    right: '7.5%',
    background: `linear-gradient(135deg,${color.primary[500]} 14.29%,${color.periwinkle[500]} 85.71%)`,
    color: color.neutral[0],
    '@media': { [compactScene]: { right: 0, top: '80%' } },
  },
]);
export const cardPreview = style({
  position: 'absolute',
  inset: 0,
  maskImage: 'linear-gradient(transparent, #000 19.74%)',
  filter: 'drop-shadow(0 10.4px 15.6px rgba(13,26,46,.12))',
});
export const staticPass = style({
  position: 'absolute',
  left: '50%',
  top: '24%',
  height: '51.58%',
  maxWidth: '75%',
  transform: 'translateX(-50%) rotate(3deg)',
});
globalStyle(`${staticPass} > *`, { width: '100%' });

export const details = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: space[12],
});
export const tag = style({
  selectors: {
    'span&': {
      ...typography.caption,
      borderRadius: radius[8],
      marginBottom: space[4],
    },
  },
});
export const description = style({
  ...typography.bodyL,
  color: color.neutral[500],
  margin: 0,
  wordBreak: 'keep-all',
});
export const stats = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: space[12],
  width: '100%',
  margin: '20px 0 0',
});
globalStyle(`${stats} div`, {
  padding: space[24],
  background: color.periwinkle[100],
  borderRadius: radius[16],
});
globalStyle(`${stats} dt`, {
  ...typography.caption,
  color: color.neutral[500],
});
globalStyle(`${stats} dd`, {
  ...typography.h3,
  color: color.primary[500],
  margin: `${space[4]} 0 0`,
});
export const footer = style({
  width: '100%',
  marginTop: 'auto',
  paddingTop: space[24],
});

export const entryLink = style([
  button({ variant: 'dark', size: 'large', display: 'block' }),
  { textDecoration: 'none' },
]);
