import { globalStyle, style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import { color, gradient, space, typography } from '@/styles/token';

export const mobile = '(max-width: 640px)';
export const tablet = '(max-width: 900px)';
export const shortScreen = '(max-height: 600px)';
export const gutter = 'clamp(16px, 4vw, 24px)';
// 섹션이 화면 상단에 닿아도 두 줄로 접히는 모바일 메뉴 아래에 제목이 보인다.
export const sectionTop = '120px';
const sectionSpace = 'clamp(64px, 10vw, 120px)';
export const sectionPadding = `${sectionTop} ${sectionSpace}`;

export const page = style({
  color: color.neutral[900],
  background: color.neutral[0],
  wordBreak: 'keep-all',
  overflowWrap: 'break-word',
});
globalStyle(`html:has(${page})`, {
  scrollSnapType: 'y mandatory',
  scrollBehavior: 'smooth',
  '@media': {
    '(prefers-reduced-motion: reduce)': { scrollBehavior: 'auto' },
  },
});
// 화면보다 긴 섹션 안에서는 브라우저가 자유롭게 스크롤하도록 섹션 전체를 기준으로 삼는다.
globalStyle(`${page} section`, {
  scrollSnapAlign: 'start',
  scrollSnapStop: 'always',
});
globalStyle(`${page} :where(p,h1,h2,h3,ol,ul)`, { margin: 0 });
globalStyle(`${page} :where(ol,ul)`, { padding: 0, listStyleType: 'none' });
globalStyle(`${page} a`, { textDecoration: 'none' });
globalStyle(`${page} :is(button,a,summary):focus-visible`, {
  outline: `3px solid ${color.primary[400]}`,
  outlineOffset: space[4],
});

export const container = style({
  width: `calc(100% - 2 * ${gutter})`,
  maxWidth: '1224px',
  marginInline: 'auto',
});
export const softBackground = style({
  background: `radial-gradient(40% 60% at 10% 10%, ${color.sky[50]}, ${color.neutral[0]}), radial-gradient(75% 90%, ${color.periwinkle[50]}, ${color.neutral[0]})`,
  backgroundBlendMode: 'multiply',
});
export const title = style({
  ...typography.h1,
  fontSize: 'clamp(28px, 3.6vw, 40px)',
  lineHeight: 1.3,
  textWrap: 'balance',
});
export const accent = style({
  backgroundImage: gradient.text.inkViolet,
  backgroundClip: 'text',
  color: 'transparent',
  '@media': {
    '(forced-colors: active)': { color: 'CanvasText' },
  },
});
export const description = style({
  ...typography.bodyM,
  color: color.neutral[500],
  lineHeight: '26px',
  marginTop: space[16],
});
export const fluidImage = style({
  display: 'block',
  width: '100%',
  height: 'auto',
});

export const threeColumns = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: space[16],
  '@media': {
    [mobile]: { gridTemplateColumns: '1fr' },
  },
});
export const divider = style({
  display: 'inline-block',
  width: 1,
  height: '0.7em',
  background: 'currentColor',
  marginInline: space[8],
});

export const lastInvitation = style({
  minHeight: '100dvh',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  textAlign: 'center',
  padding: `${sectionTop} ${gutter} ${sectionSpace}`,
  color: color.neutral[0],
  background: color.neutral[900],
});
export const invitationDescription = style({
  ...typography.bodyM,
  marginTop: '6px',
  color: color.neutral[400],
  textWrap: 'balance',
  '@media': {
    [mobile]: { ...typography.bodyS },
  },
});
globalStyle(`${invitationDescription} ${divider}`, {
  '@media': { [mobile]: { display: 'block', height: 0 } },
});
export const invitationLink = style([
  button({ size: 'large' }),
  {
    selectors: {
      'a&': { marginTop: space[24], paddingInline: space[48] },
    },
    ':hover': { background: color.primary[600] },
  },
]);
