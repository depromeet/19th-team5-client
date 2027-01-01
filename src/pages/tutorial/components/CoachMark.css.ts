import { globalStyle, style } from '@vanilla-extract/css';
import * as highlight from '@/components/common/Highlight.css';
import { color, space, typography } from '@/styles/token';

// 딤 위에서도 연습 대상과 건너뛰기를 직접 조작한다.
export const dim = style({
  selectors: {
    'button&': { background: `${color.neutral[900]}99`, pointerEvents: 'none' },
  },
});

const compact = '(max-height: 840px), (max-width: 960px)';
const short = '(max-height: 740px), (max-width: 767px)';
export const coach = style({
  position: 'relative',
  WebkitFontSmoothing: 'antialiased',
  vars: { '--coach-offset': '-326px' },
  selectors: {
    'aside&': {
      gap: space[12],
      maxWidth: 'calc(100% - 24px)',
      boxShadow: '0 20px 56px rgb(14 26 46 / 16%)',
    },
    '&[data-placement=candidates]': { vars: { '--coach-offset': '-34px' } },
    '&[data-placement=questions]': { vars: { '--coach-offset': '36px' } },
    '&[data-placement=send]': { vars: { '--coach-offset': '-284px' } },
  },
  '@media': {
    '(min-width: 1181px) and (max-width: 1650px)': {
      selectors: {
        '&[data-placement=timer], &[data-placement=npc]': {
          vars: { '--coach-offset': '-180px' },
        },
      },
    },
    '(min-height: 841px) and (min-width: 961px)': {
      selectors: {
        '&[data-placement=send]': { vars: { '--coach-offset': '-279px' } },
      },
    },
    [compact]: {
      selectors: { 'aside&': { gap: space[8], padding: space[16] } },
    },
    [short]: { selectors: { 'aside&': { gap: space[4], padding: space[12] } } },
  },
});

export const row = style({
  ...typography.bodyS,
  color: color.neutral[500],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});
export const next = style({
  pointerEvents: 'auto',
  selectors: {
    'button&': {
      minWidth: '65px',
      padding: `${space[8]} ${space[20]}`,
    },
  },
});
globalStyle(`.${coach} h2`, {
  whiteSpace: 'pre-line',
  wordBreak: 'keep-all',
  textWrap: 'balance',
  '@media': {
    [compact]: { ...typography.title },
    [short]: { ...typography.bodyLStrong },
  },
});
globalStyle(`.${coach} p`, {
  color: color.neutral[500],
  lineHeight: '26px',
  whiteSpace: 'pre-line',
  wordBreak: 'keep-all',
  textWrap: 'pretty',
  '@media': { [compact]: { ...typography.bodyS } },
});
const lowCoach = `aside.${coach}:is([data-placement=timer], [data-placement=npc])`;
globalStyle(lowCoach, {
  '@media': {
    '(min-width: 500px) and (max-height: 360px)': {
      width: 'calc(100% - 144px)',
    },
  },
});
// 아주 낮은 화면에서는 시안의 줄바꿈 대신 카드 폭에 맞춰 흘려 세 줄을 넘기지 않는다.
globalStyle(`${lowCoach} p`, {
  '@media': { '(max-height: 360px)': { whiteSpace: 'normal' } },
});

const message = `.${highlight.message}:has(.${coach})`;
globalStyle(message, { paddingBlock: 0 });
globalStyle(`${message}[data-above=false]`, { paddingTop: '6px' });
globalStyle(`${message}[data-above=true]`, { marginBottom: '-4px' });
globalStyle(`${message}:has([data-placement=send])`, {
  '@media': {
    '(min-height: 841px) and (min-width: 961px)': { marginBottom: '-35px' },
  },
});
globalStyle(`${message} > svg`, {
  width: space[20],
  height: space[8],
  marginTop: '2px',
  background: color.neutral[0],
  clipPath: 'polygon(0 100%, 50% 0, 100% 100%)',
});
globalStyle(`${message}[data-above=true] > svg`, {
  marginTop: 0,
  marginBottom: '2px',
  zIndex: 1,
  transform: 'translateX(-50%) rotate(180deg)',
});
globalStyle(`${message}:has([data-placement=questions]) > svg`, {
  left: 'max(94px, calc(50% - 526px)) !important',
});
globalStyle(`${message}:has([data-placement=send]) > svg`, {
  marginLeft: '47px',
});

const landscape = '(max-height: 610px) and (min-width: 768px)';
const smallLandscape =
  '(min-width: 500px) and (max-width: 767px) and (max-height: 610px)';
const document = `.${coach}[data-placement=document]`;
globalStyle(`aside${document}`, {
  '@media': {
    [landscape]: {
      position: 'fixed',
      top: '144px',
      left: 'max(12px, (100% - 768px) / 2) !important',
    },
    [smallLandscape]: {
      position: 'fixed',
      width: 'calc(50vw - 24px)',
      left: '12px !important',
      top: 'max(80px, 50dvh - 88px)',
    },
  },
});
globalStyle(`.${highlight.message}:has(${document}) > svg`, {
  '@media': { [`${landscape}, ${smallLandscape}`]: { display: 'none' } },
});
// 마이크를 켠 뒤에는 읽을 질문 위를 비운다.
globalStyle(`${message}:has([data-placement=read])`, {
  '@media': {
    '(min-width: 768px) and (min-height: 611px)': {
      top: '112px',
      bottom: 'auto !important',
    },
  },
});
globalStyle(`${message}:has([data-placement=read]) > svg`, { display: 'none' });
globalStyle(`aside.${coach}[data-placement=read]`, {
  '@media': {
    '(min-width: 768px) and (min-height: 611px)': {
      left: 'calc(100% - 396px) !important',
    },
  },
});
const sheet = `.${coach}:is([data-placement=candidates],[data-placement=questions],[data-placement=send],[data-placement=read],[data-placement=end])`;
// 낮은 화면에서는 질문 시트와 진행 바가 겹치지 않는 상단 여백에 둔다.
globalStyle(`aside${sheet}`, {
  '@media': {
    [landscape]: {
      position: 'fixed',
      left: '16px !important',
      top: space[12],
      width: 'min(540px, 55vw)',
    },
  },
});
globalStyle(`.${highlight.message}:has(${sheet}) > svg`, {
  '@media': { [`${landscape}, (max-width: 767px)`]: { display: 'none' } },
});
globalStyle(`.${highlight.message}:has(${sheet})`, {
  '@media': {
    '(max-width: 767px)': { top: '80px', bottom: 'auto !important' },
    '(max-width: 767px) and (max-height: 540px)': { top: '56px' },
  },
});
