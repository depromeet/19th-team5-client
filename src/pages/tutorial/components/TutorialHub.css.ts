import { globalStyle, style } from '@vanilla-extract/css';
import { root } from '@/components/space/SpaceShell.css';
import * as chat from '@/pages/lobby/components/WorldChatBar.css';
import * as lobby from '@/pages/lobby/LobbyPage.css';
import { color, radius, space, typography } from '@/styles/token';

export const backdrop = style({
  WebkitFontSmoothing: 'antialiased',
  height: '100dvh',
  background: color.neutral[100],
});
globalStyle(`${backdrop}[data-skip=true] > *`, { visibility: 'hidden' });
globalStyle(`${backdrop} .${root}`, { background: color.neutral[100] });
globalStyle(`${backdrop} .${lobby.sceneError}`, { display: 'none' });

// 허브 배경은 스크롤할 수 없으므로 예시 메시지 세 개를 모두 보여준다.
globalStyle(`${backdrop} .${chat.panel}`, {
  height: 'min(358px, calc(100dvh - 150px))',
  bottom: space[4],
});
globalStyle(`${backdrop} .${chat.header}`, { gap: space[8] });
globalStyle(`${backdrop} .${chat.tabButton}`, { paddingBlock: space[8] });
globalStyle(`${backdrop} .${chat.pinned}`, { padding: space[12] });
globalStyle(`${backdrop} .${chat.pinned} .${chat.noticeTag}`, {
  paddingBlock: '2px',
});
globalStyle(`${backdrop} .${chat.messages}`, { gap: space[16] });
globalStyle(`${backdrop} .${chat.message}`, { alignItems: 'center' });
globalStyle(`${backdrop} .${chat.message} small`, {
  ...typography.tag,
  display: 'block',
});
globalStyle(`${backdrop} .${chat.message} p`, {
  ...typography.bodyM,
  marginTop: '2px',
  lineHeight: '26px',
});
globalStyle(`${backdrop} .${chat.composer} input::placeholder`, {
  color: color.neutral[300],
});

export const kiosk = style({
  position: 'absolute',
  left: 'calc(50% - 400px)',
  top: 'calc(50% - 80px)',
});
globalStyle(`${kiosk} kbd`, { lineHeight: '22px' });

export const clock = style({
  position: 'absolute',
  right: 'clamp(16px, 4vw, 68px)',
  bottom: space[32],
  '@media': { '(max-width: 540px)': { display: 'none' } },
});

const short = '(max-height: 480px)';
const compact = `(max-width: 540px), ${short}`;

export const dialog = style({
  WebkitFontSmoothing: 'antialiased',
  boxShadow: '0 20px 56px rgb(14 26 46 / 16%)',
  textAlign: 'center',
  wordBreak: 'keep-all',
  '@media': {
    [compact]: { selectors: { 'dialog&': { padding: space[16] } } },
  },
});
// 첫 자동 포커스에만 기본 테두리를 빼고, Tab으로 돌아오면 다시 표시한다.
globalStyle(`${dialog} button[autofocus]:focus-visible`, { outline: 'none' });
globalStyle(`${dialog} > div`, {
  '@media': { [short]: { marginTop: space[12] } },
});
globalStyle(`${dialog} h2`, {
  '@media': { [short]: { ...typography.title } },
});
globalStyle(`${dialog} button`, {
  '@media': {
    [compact]: {
      ...typography.bodySStrong,
      minHeight: '44px',
      paddingInline: space[8],
    },
  },
});

export const description = style({
  selectors: {
    'dialog p&': {
      color: color.neutral[500],
      lineHeight: '26px',
      marginTop: space[12],
    },
  },
  '@media': {
    [short]: {
      selectors: { 'dialog p&': { ...typography.bodyS, marginTop: space[4] } },
    },
  },
});

export const flows = style({
  display: 'grid',
  gap: space[12],
  textAlign: 'left',
  '@media': { [short]: { gap: space[8] } },
});

export const flow = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[16],
  padding: `${space[16]} ${space[20]} ${space[16]} ${space[16]}`,
  borderRadius: radius[16],
  background: color.neutral[25],
  selectors: {
    '&[aria-current]': {
      background: color.primary[50],
      boxShadow: `inset 0 0 0 1.5px ${color.primary[300]}`,
    },
  },
  '@media': {
    '(min-width: 541px) and (min-height: 481px)': {
      selectors: {
        '&[aria-current]': { padding: '17.5px 21.5px 17.5px 17.5px' },
      },
    },
    '(max-width: 540px)': { gap: space[8], padding: space[12] },
    [short]: { padding: space[8] },
  },
});

export const avatar = style({
  selectors: { 'span&': { background: color.neutral[0] } },
});
globalStyle(`${avatar} img`, { transform: 'scale(1.06)' });
globalStyle(`${flows}:has([aria-current]) .${flow} > span:last-child`, {
  justifyContent: 'center',
  minWidth: space[48],
});

export const detail = style({
  ...typography.bodyS,
  flex: 1,
  display: 'grid',
  gap: space[4],
  lineHeight: '22px',
  color: color.neutral[500],
  '@media': { [short]: { gap: 0, lineHeight: typography.bodyS.lineHeight } },
});

export const title = style({
  ...typography.bodyLStrong,
  color: color.neutral[900],
  selectors: { '&[data-done=true]': { color: color.neutral[500] } },
  '@media': { [short]: { ...typography.bodyMStrong } },
});

export const current = style({
  selectors: { 'span&': { color: color.primary[600] } },
});
