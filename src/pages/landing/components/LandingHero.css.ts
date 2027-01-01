import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import { logo, menuLink } from '@/components/common/GNB.css';
import { color, radius, space, typography } from '@/styles/token';
import { gutter, mobile, sectionTop, shortScreen } from '../HomePage.css';

export const header = style({
  position: 'fixed',
  inset: '0 0 auto',
  zIndex: 10,
});
globalStyle(`${header} ${logo}`, { translate: '0 5px' });
globalStyle(`${header} ${menuLink}`, {
  minWidth: space[64],
  color: color.neutral[500],
});
export const hero = style({
  position: 'relative',
  isolation: 'isolate',
  minHeight: '100dvh',
  display: 'grid',
  placeItems: 'center',
  textAlign: 'center',
  padding: `${sectionTop} ${gutter} clamp(176px, 25.3dvh, 238px)`,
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
  width: 'min(100%, 900px)',
  minWidth: 0,
});
export const headline = style({
  ...typography.display,
  width: '100%',
  fontSize: 'clamp(36px, 5vw, 56px)',
  lineHeight: 64 / 56,
  textWrap: 'balance',
});
// 900 × 64 프레임은 유지하고 데스크톱에서 글자의 시작점과 기준선만 맞춘다.
globalStyle(`${headline} > span`, {
  '@media': {
    '(min-width: 1272px)': { display: 'block', translate: '-1px 1px' },
  },
});
export const heroDescription = style({
  ...typography.title,
  width: '100%',
  color: color.neutral[500],
  textWrap: 'balance',
  '@media': { [mobile]: { ...typography.bodyMStrong, maxWidth: '20em' } },
});
export const lobbyLink = style([
  button({ variant: 'dark', size: 'large' }),
  { width: 'min(100%, 247px)' },
]);
export const scrollHint = style({
  ...typography.caption,
  position: 'absolute',
  bottom: '36px',
  left: 'calc(50% + 2.5px)',
  width: '65px',
  transform: 'translateX(-50%)',
  display: 'grid',
  justifyItems: 'center',
  gap: space[8],
  color: color.neutral[500],
  '@media': {
    [mobile]: { bottom: space[24] },
    [shortScreen]: {
      bottom: space[20],
      display: 'flex',
      alignItems: 'center',
      width: 'max-content',
    },
  },
});
// Figma 모션(Mouse 3313:6683): 1.2초마다 12px 내려갔다가 올라온 뒤 잠시 멈춘다.
const mouseScroll = keyframes({
  '0%': { translate: '0 0', animationTimingFunction: 'ease-in' },
  '16.67%': { translate: '0 12px', animationTimingFunction: 'ease-out' },
  '41.67%': { translate: '0 0' },
  '100%': { translate: '0 0' },
});
export const mouse = style({
  width: space[24],
  height: '36px',
  border: `1.5px solid ${color.neutral[500]}`,
  borderRadius: radius.full,
  display: 'flex',
  justifyContent: 'center',
  paddingTop: '6px',
  marginBottom: space[8],
  '@media': {
    [shortScreen]: { display: 'none' },
    '(prefers-reduced-motion: no-preference)': {
      animation: `${mouseScroll} 1.2s infinite`,
    },
  },
  '::after': {
    content: '""',
    width: '3px',
    height: space[8],
    borderRadius: radius.full,
    background: color.neutral[500],
  },
});
