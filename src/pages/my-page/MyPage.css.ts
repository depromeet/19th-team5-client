import { globalStyle, style } from '@vanilla-extract/css';
import * as nav from '@/components/common/GNB.css';
import { color, gradient, space, typography } from '@/styles/token';

export const page = style({
  minHeight: '100dvh',
  wordBreak: 'keep-all',
  // 시안의 두 방사형 그라데이션을 화면 비율에 맞춰 배치한다.
  background: [
    `radial-gradient(180% 128% at -36% -36%, ${color.sky[400]}78, transparent)`,
    `radial-gradient(145% 99% at 128% 134%, ${color.primary[200]}A3, transparent)`,
    color.neutral[0],
  ].join(', '),
  backgroundBlendMode: 'multiply',
  ...typography.bodyM,
  color: color.neutral[900],
});

export const header = style({});
globalStyle(`${header} ${nav.memberLink}:not([aria-current]):not(:disabled)`, {
  color: color.neutral[500],
});
globalStyle(`${header} ${nav.filledButton}`, {
  background: gradient.button.primary,
});
globalStyle(`${header} ${nav.ticket}`, {
  background: color.neutral[25],
  color: color.primary[800],
  justifyContent: 'center',
});
globalStyle(`${header} ${nav.ticketCount}`, { color: color.primary[500] });
globalStyle(`${header} ${nav.ticketIcon}`, { display: 'none' });

export const layout = style({
  display: 'grid',
  gridTemplateColumns: '288px minmax(0, 1fr)',
  alignItems: 'start',
  gap: 24,
  width: 'min(1224px, calc(100% - 48px))',
  margin: '0 auto',
  padding: '32px 0 96px',
  minWidth: 0,
  selectors: {
    '&[data-detail=true]': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
  '@media': {
    '(max-width: 900px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    '(max-width: 600px)': {
      width: 'calc(100% - 32px)',
      paddingBlock: 16,
      gap: 16,
    },
  },
});

const surface = {
  border: `1px solid ${color.neutral[100]}`,
  borderRadius: 24,
  backgroundColor: color.neutral[0],
};

export const sidebar = style({ display: 'grid', gap: 12 });

export const logout = style({
  ...surface,
  ...typography.bodyS,
  color: color.danger[500],
  textAlign: 'left',
  paddingInline: 40,
  minHeight: 84,
  cursor: 'pointer',
  ':hover': { backgroundColor: color.neutral[25] },
  '@media': {
    '(max-width: 900px)': { minHeight: 56, paddingInline: 28 },
    '(max-width: 600px)': { textAlign: 'center' },
  },
});

export const withdraw = style({
  ...typography.bodyLStrong,
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  marginLeft: 'auto',
  padding: '12px 16px',
  border: 'none',
  background: 'transparent',
  color: color.neutral[400],
  cursor: 'pointer',
  ':hover': { color: color.neutral[600] },
});

export const navigation = style({
  ...surface,
  padding: '32px 24px',
  display: 'grid',
  gap: 8,
  '@media': {
    '(max-width: 900px)': {
      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
      padding: 12,
    },
  },
});

export const navLink = style({
  padding: 16,
  ...typography.bodyM,
  lineHeight: '26px',
  color: color.neutral[500],
  borderRadius: 12,
  textDecoration: 'none',
  '@media': { '(max-width: 600px)': { padding: 12, textAlign: 'center' } },
  selectors: {
    '&[aria-current=page]': {
      color: color.neutral[900],
      backgroundColor: color.neutral[25],
      ...typography.bodyMStrong,
    },
  },
  ':hover': { backgroundColor: color.neutral[25] },
});

export const panel = style({
  ...surface,
  padding: 48,
  overflowWrap: 'anywhere',
  minWidth: 0,
  display: 'grid',
  gap: 24,
  '@media': { '(max-width: 600px)': { padding: 24 } },
});

globalStyle(`${layout} a`, { textDecoration: 'none' });
globalStyle(`${panel} > a`, {
  color: color.neutral[600],
  ...typography.bodySStrong,
  justifySelf: 'start',
});
globalStyle(`${panel} h1`, {
  ...typography.h2,
  margin: 0,
  '@media': { '(max-width:600px)': typography.h3 },
});
globalStyle(`${panel} :where(h2)`, { ...typography.title, margin: 0 });
globalStyle(`${panel} :where(p)`, { margin: 0 });

export const split = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 288px',
  gap: 24,
  alignItems: 'start',
  '@media': {
    '(max-width: 1100px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
});
export const detailSplit = style([
  split,
  {
    gridTemplateColumns: 'minmax(0, 808fr) minmax(260px, 392fr)',
    '@media': {
      '(max-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
  },
]);
export const aside = style({
  ...surface,
  overflowWrap: 'anywhere',
  display: 'grid',
  gap: 16,
  padding: 24,
});
export const stack = style({ display: 'grid', gap: 16 });
export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  flexWrap: 'wrap',
});
export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
});
export const muted = style({ ...typography.bodyS, color: color.neutral[500] });
export const card = style({
  border: surface.border,
  borderRadius: 16,
  padding: 24,
  display: 'grid',
  gap: 12,
});
export const banner = style([
  card,
  { border: 0, backgroundColor: color.primary[50] },
]);
export const notice = style({
  backgroundColor: color.neutral[25],
  padding: '12px 16px',
  borderRadius: 12,
  color: color.neutral[700],
});
export const linkCard = style([
  card,
  {
    textDecoration: 'none',
    color: 'inherit',
    ':hover': { borderColor: color.primary[300] },
  },
]);
export const select = style({
  font: 'inherit',
  color: 'inherit',
  border: surface.border,
  borderRadius: 10,
  padding: 10,
  background: color.neutral[0],
});
export const schedulePanel = style([
  panel,
  {
    gap: 16,
    '@media': { '(min-width: 601px)': { padding: 40 } },
  },
]);
globalStyle(`${schedulePanel} > h1`, { marginBottom: 16 });
globalStyle(`${schedulePanel} > section + section > h2`, { marginTop: 16 });
export const calendarPanel = style([
  aside,
  {
    '@media': {
      '(min-width: 1101px) and (min-height: 500px)': {
        position: 'sticky',
        top: 24,
        maxHeight: 'calc(100dvh - 48px)',
        overflowY: 'auto',
      },
    },
  },
]);
globalStyle(`${calendarPanel} > ${row} strong`, typography.bodyMStrong);
globalStyle(`${calendarPanel} > ${row} ${actions}`, { gap: 4 });
globalStyle(`${calendarPanel} > ${row} button`, {
  color: color.neutral[800],
  padding: 0,
  minHeight: 24,
  '@media': { '(pointer: coarse)': { padding: 8, minHeight: 40 } },
});
globalStyle(`${calendarPanel} > p`, { margin: 0 });
export const calendar = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  textAlign: 'center',
  gap: 4,
  alignItems: 'center',
});
export const legend = style([muted, { display: 'flex', gap: 12 }]);
globalStyle(`${legend} span`, {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
});
globalStyle(`${legend} span::before`, {
  content: '""',
  width: 8,
  height: 8,
  borderRadius: '50%',
  backgroundColor: color.neutral[300],
});
globalStyle(`${legend} span:first-child::before`, {
  backgroundColor: color.primary[500],
});
export const booking = style([
  card,
  {
    padding: '20px 24px',
    '@media': { '(max-width: 600px)': { padding: 16 } },
    selectors: {
      '&[data-next=true]': {
        background: gradient.surface.deepInk,
        color: color.neutral[0],
        borderColor: color.periwinkle[400],
      },
    },
  },
]);
globalStyle(`${booking} > ${row}`, { alignItems: 'flex-start' });
globalStyle(`${booking} strong`, typography.title);
globalStyle(`${booking}[data-next=true] strong`, {
  ...typography.h3,
  '@media': { '(max-width:600px)': typography.title },
});
globalStyle(`${booking} ${actions}`, { marginLeft: 'auto' });
globalStyle(`${booking} p`, {
  ...typography.bodyS,
  lineHeight: '22px',
  color: color.neutral[500],
  marginTop: 4,
});
globalStyle(`${booking}[data-next=true] p`, { color: color.neutral[100] });
export const bookingNotice = style([
  notice,
  {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    ...typography.bodyS,
    color: color.neutral[500],
    textWrap: 'pretty',
    selectors: {
      '&[data-confirmed=true]': {
        background: color.primary[50],
        color: color.primary[500],
      },
      '&[data-locked=true]': {
        background: color.danger[50],
        color: color.danger[500],
      },
      [`${booking}[data-next=true] &`]: {
        background: `${color.neutral[0]}1F`,
        color: color.neutral[0],
      },
    },
  },
]);
globalStyle(`${bookingNotice} svg`, { flexShrink: 0 });

export const day = style({
  border: 0,
  borderRadius: 8,
  background: 'transparent',
  ...typography.bodyS,
  padding: 0,
  color: color.neutral[700],
  height: 32,
  cursor: 'pointer',
  selectors: {
    '&[aria-current=date]': { fontWeight: 700, color: color.neutral[900] },
    '&[data-status=reserved]': {
      backgroundColor: color.periwinkle[50],
      color: color.primary[500],
      fontWeight: 700,
    },
    '&[data-status=complete]': {
      backgroundColor: color.neutral[25],
      color: color.neutral[500],
    },
    '&:hover:not([data-status])': { backgroundColor: color.neutral[100] },
    '&[aria-pressed=true]': {
      boxShadow: `inset 0 0 0 2px ${color.primary[600]}`,
    },
  },
});
export const summary = style({
  cursor: 'pointer',
  fontWeight: 600,
  minHeight: 24,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  listStyle: 'none',
  selectors: { '&::-webkit-details-marker': { display: 'none' } },
});
export const error = style({ color: color.danger[600] });
export const modal = style({
  color: color.neutral[900],
  maxWidth: 'calc(100% - 32px)',
  maxHeight: 'calc(100dvh - 32px)',
  overflowY: 'auto',
});
// 상단 메뉴가 한 줄인 화면에서는 스크롤해도 메뉴 아래부터 본문만 어둡게 덮는다.
const desktop = '(min-width: 901px)';
globalStyle(`${modal}::backdrop`, {
  '@media': { [desktop]: { background: 'transparent' } },
});
globalStyle(`${page}:has(${modal}:modal)`, {
  '@media': { [desktop]: { position: 'relative' } },
});
globalStyle(`${page}:has(${modal}:modal)::after`, {
  '@media': {
    [desktop]: {
      content: '""',
      position: 'absolute',
      inset: `${space[80]} 0 0`,
      zIndex: 2,
      background: `${color.neutral[900]}99`,
    },
  },
});
export const confirmDialog = style([modal, { textAlign: 'center' }]);
globalStyle(`${confirmDialog} button`, {
  '@media': { '(max-width:420px)': { paddingInline: 8 } },
});
globalStyle(`${confirmDialog} > p`, {
  lineHeight: '26px',
  color: color.neutral[500],
});
// 스크롤로 가려진 상단 메뉴는 제외하고 보이는 본문을 기준으로 가운데 정렬한다.
const visibleHeader = `clamp(0px, ${space[80]} - var(--account-scroll-y, 0px), ${space[80]})`;
export const accountDialog = style([
  confirmDialog,
  {
    '@media': {
      [desktop]: {
        top: visibleHeader,
        maxHeight: `calc(100dvh - ${visibleHeader} - ${space[32]})`,
      },
    },
  },
]);
globalStyle(`html:has(${accountDialog}:modal)`, {
  overflow: 'hidden',
  scrollbarGutter: 'stable',
});
export const fields = style({
  display: 'grid',
  gap: 32,
  minWidth: 0,
  border: 0,
  padding: 0,
  margin: 0,
});
export const tags = style({ display: 'flex', flexWrap: 'wrap', gap: 8 });
export const profile = style({
  display: 'grid',
  gridTemplateColumns: '160px minmax(0, 1fr)',
  alignItems: 'center',
  gap: 32,
  overflowWrap: 'anywhere',
  '@media': { '(max-width: 600px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const portrait = style({
  width: 160,
  height: 189,
  objectFit: 'contain',
  objectPosition: 'bottom',
  background: color.neutral[25],
  borderRadius: 18,
  border: `1px solid ${color.neutral[0]}`,
});
globalStyle(`${profile} h2`, {
  ...typography.h1,
  marginBottom: 4,
  '@media': { '(max-width:600px)': typography.h2 },
});
globalStyle(`${profile} ${muted}`, {
  ...typography.bodyL,
  overflowWrap: 'anywhere',
});
export const facts = style({
  display: 'grid',
  gap: 12,
  paddingTop: 16,
  borderTop: `1px solid ${color.neutral[100]}`,
  ...typography.bodyMStrong,
  color: color.neutral[500],
});
globalStyle(`${facts} p`, {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  columnGap: 24,
  '@media': { '(max-width: 600px)': { columnGap: 12 } },
});
globalStyle(`${facts} span`, {
  width: 88,
  '@media': { '(max-width:600px)': { width: 68 } },
});
globalStyle(`${facts} strong`, {
  ...typography.bodyL,
  color: color.neutral[900],
});

export const keyword = style({
  padding: '12px 16px',
  borderRadius: 32,
  display: 'inline-flex',
  gap: 8,
  ...typography.bodyMStrong,
  '@media': {
    '(max-width: 600px)': { ...typography.bodySStrong, padding: '8px 12px' },
  },
  background: color.neutral[25],
  selectors: {
    '&:nth-child(-n+3)': {
      background: color.primary[500],
      color: color.neutral[0],
    },
    '&:nth-child(4)': {
      background: color.primary[50],
      color: color.primary[600],
    },
  },
});

globalStyle(`${summary} svg`, { flexShrink: 0 });
globalStyle(`details[open] > ${summary} svg`, { transform: 'rotate(180deg)' });
export const question = style([
  card,
  {
    padding: '20px 24px',
    selectors: { '&[open]': { borderColor: color.primary[300] } },
  },
]);
export const answer = style({
  display: 'grid',
  gap: 12,
  paddingTop: 12,
  lineHeight: '26px',
  whiteSpace: 'pre-wrap',
});
export const empty = style([
  notice,
  {
    display: 'grid',
    justifyItems: 'center',
    textAlign: 'center',
    gap: 16,
    padding: '48px 16px',
    color: color.neutral[500],
  },
]);
export const record = style([
  linkCard,
  {
    border: 0,
    borderRadius: 0,
    borderBottom: `1px solid ${color.neutral[100]}`,
    padding: '20px 0',
    gridTemplateColumns: 'auto minmax(0,1fr) auto',
    alignItems: 'center',
    gap: 24,
    '@media': { '(max-width:600px)': { gap: 8, padding: '16px 0' } },
  },
]);
export const recordsPanel = style([panel, { gap: 40 }]);
export const group = style({
  display: 'grid',
  marginInline: 12,
  selectors: { '& + &': { marginTop: 8 } },
  '@media': { '(max-width: 600px)': { marginInline: 0 } },
});
globalStyle(`${group} > p`, {
  ...typography.bodyLStrong,
  color: color.neutral[500],
  paddingBottom: 8,
  borderBottom: `1px solid ${color.neutral[100]}`,
});
globalStyle(`${record} time`, {
  ...typography.h3,
  minWidth: 80,
  '@media': { '(max-width:600px)': { minWidth: 0, ...typography.bodyMStrong } },
});
globalStyle(`${record} > div`, { gap: 4 });
globalStyle(`${record} strong`, { ...typography.title });
globalStyle(`${record} ${muted}`, { ...typography.bodyM, lineHeight: '26px' });
globalStyle(`${record} ${tags}`, { marginTop: 4 });
globalStyle(`${record} > svg`, { color: color.neutral[500] });
globalStyle(`${detailSplit} h1`, {
  ...typography.h1,
  '@media': {
    '(max-width:700px)': { ...typography.h3 },
    '(max-width:440px)': typography.title,
  },
});
globalStyle(`${detailSplit} aside`, {
  ...typography.bodyS,
  gap: 16,
  lineHeight: '22px',
  color: color.neutral[500],
});
globalStyle(`${detailSplit} aside ${row} strong, ${detailSplit} aside h2`, {
  ...typography.bodySStrong,
  color: color.neutral[900],
});
