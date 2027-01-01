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
  WebkitFontSmoothing: 'antialiased',
  color: color.neutral[900],
  background: color.neutral[0],
  wordBreak: 'keep-all',
  overflowWrap: 'break-word',
});
globalStyle(`html:has(${page})`, {
  scrollBehavior: 'smooth',
  '@media': {
    '(prefers-reduced-motion: reduce)': { scrollBehavior: 'auto' },
  },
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
  height: '11px',
  verticalAlign: 'middle',
  background: 'currentColor',
  marginInline: space[8],
});

// CTA는 상단 여백 120px을 포함해 높이 378px이다.
export const lastInvitation = style({
  minHeight: '378px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  padding: `${sectionTop} ${gutter} ${space[64]}`,
  color: color.neutral[0],
  background: color.neutral[900],
});
export const invitationDescription = style({
  ...typography.bodyM,
  marginTop: space[8],
  lineHeight: '26px',
  color: color.neutral[400],
  textWrap: 'balance',
  '@media': {
    [mobile]: { ...typography.bodyS },
  },
});
globalStyle(`${invitationDescription} ${divider}`, {
  '@media': { [mobile]: { display: 'block', height: 0 } },
});
// Pretendard 16px / 26px 본문의 기준선을 피그마의 데스크톱 프레임에 맞춘다.
globalStyle(`${description}, ${invitationDescription}`, {
  '@media': { '(min-width: 1272px)': { translate: '0 1px' } },
});
export const invitationLink = style([
  button({ size: 'large' }),
  {
    selectors: {
      'a&': { marginTop: space[24], width: '183px', paddingInline: space[48] },
    },
  },
]);
