import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import { menuLink } from '@/components/common/GNB.css';
import { color, radius, space, typography } from '@/styles/token';
import { gutter, mobile, shortScreen } from '../HomePage.css';

export const header = style({
  position: 'fixed',
  inset: '0 0 auto',
  zIndex: 10,
  background: color.neutral[0],
  selectors: {
    '&[data-scrolled="true"]': { boxShadow: `0 1px ${color.neutral[100]}` },
  },
});
export const backToTop = style([
  button({ variant: 'outline' }),
  {
    position: 'fixed',
    zIndex: 9,
    right: `calc(${space[24]} + env(safe-area-inset-right, 0px))`,
    bottom: `calc(${space[24]} + env(safe-area-inset-bottom, 0px))`,
    width: space[48],
    height: space[48],
    padding: 0,
    borderRadius: radius.full,
    border: `1px solid ${color.neutral[200]}`,
    boxShadow: '0 4px 16px rgba(14, 26, 46, 0.12)',
    ':hover': { color: color.primary[600], background: color.primary[50] },
    '@media': {
      [mobile]: {
        right: `calc(${space[16]} + env(safe-area-inset-right, 0px))`,
        bottom: `calc(${space[16]} + env(safe-area-inset-bottom, 0px))`,
      },
    },
  },
]);
export const navItem = style([
  menuLink,
  { ':hover': { color: color.primary[500] } },
]);
export const login = style([navItem, { color: color.primary[500] }]);
export const headerCta = style({
  minWidth: '118px',
  minHeight: space[40],
  ':hover': { background: color.primary[600] },
  '@media': { [mobile]: { minWidth: 0 } },
});
export const signupLink = style([button({}), headerCta]);
export const hero = style({
  position: 'relative',
  isolation: 'isolate',
  minHeight: '100dvh',
  scrollSnapAlign: 'start',
  scrollSnapStop: 'always',
  display: 'grid',
  placeItems: 'center',
  textAlign: 'center',
  padding: `120px ${gutter} 176px`,
  '@media': {
    [shortScreen]: { paddingBlock: '112px 64px' },
  },
});
export const scene = style({
  pointerEvents: 'none',
  position: 'absolute',
  zIndex: -1,
  inset: `${space[40]} 0 0`,
  background: `${color.neutral[25]} url('/images/landing/lobby.webp') center / cover no-repeat`,
  '::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    background: [
      `radial-gradient(ellipse 54% 48% at 50% 42%, ${color.neutral[0]}fa 10%, ${color.neutral[0]}cc 46%, transparent 100%)`,
      `linear-gradient(to bottom, ${color.neutral[0]}66, ${color.periwinkle[50]}55 72%, ${color.neutral[0]}d9)`,
    ].join(','),
  },
  '@media': {
    [mobile]: {
      '::after': {
        background: `linear-gradient(to bottom, ${color.neutral[0]}66, ${color.neutral[0]}ec 32%, ${color.neutral[0]}c9 58%, ${color.periwinkle[50]}66 80%, ${color.neutral[0]}d9)`,
      },
    },
  },
});
export const heroCopy = style({
  display: 'flex',
  alignItems: 'center',
  flexDirection: 'column',
  gap: 'clamp(12px, 2.6dvh, 24px)',
  maxWidth: '100%',
  minWidth: 0,
});
export const roomBadge = style({
  gap: space[8],
  boxShadow: '0 8px 24px rgba(14, 26, 46, 0.08)',
  selectors: {
    'span&': {
      height: 'auto',
      padding: `11px ${space[20]}`,
      color: color.neutral[700],
      background: color.neutral[0],
    },
  },
  '::before': {
    content: '""',
    width: '6px',
    height: '6px',
    borderRadius: radius.full,
    background: color.primary[500],
  },
});
export const headline = style({
  ...typography.display,
  fontSize: 'clamp(36px, 5vw, 56px)',
  lineHeight: 1.15,
  textWrap: 'balance',
});
export const heroDescription = style({
  ...typography.bodyLStrong,
  color: color.neutral[500],
  textWrap: 'balance',
  '@media': { [mobile]: { ...typography.bodyMStrong, maxWidth: '20em' } },
});
export const heroActions = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  width: 'min(100%, 444px)',
  gap: space[12],
});
globalStyle(`${heroActions} a:hover`, {
  boxShadow: `0 4px 14px ${color.neutral[900]}26`,
});
export const heroNote = style({
  ...typography.bodyS,
  color: color.neutral[600],
});
export const scrollHint = style({
  ...typography.caption,
  position: 'absolute',
  bottom: space[40],
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'grid',
  justifyItems: 'center',
  gap: space[8],
  color: color.neutral[600],
  '@media': {
    [mobile]: { bottom: space[24] },
    [shortScreen]: { bottom: space[20], display: 'flex', alignItems: 'center' },
  },
});
const arrowBounce = keyframes({
  from: { transform: 'translateY(0)' },
  to: { transform: `translateY(${space[8]})` },
});
globalStyle(`${scrollHint} > svg`, {
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${arrowBounce} 800ms ease-in-out infinite alternate`,
    },
  },
});
export const mouse = style({
  width: space[24],
  height: '36px',
  border: `1.5px solid ${color.neutral[500]}`,
  borderRadius: radius.full,
  display: 'flex',
  justifyContent: 'center',
  paddingTop: '6px',
  '@media': { [shortScreen]: { display: 'none' } },
  '::after': {
    content: '""',
    width: '3px',
    height: space[8],
    borderRadius: radius.full,
    background: color.neutral[500],
  },
});
