import { globalStyle, style } from '@vanilla-extract/css';
import * as overlay from '@/components/interview/DocumentOverlay.css';
import * as peek from '@/pages/waiting-room/components/DocumentPeek.css';
import { space, typography } from '@/styles/token';

export const timer = style({ alignSelf: 'center' });

export const status = style({
  position: 'absolute',
  left: '50%',
  top: '116px',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 480px)': { transform: 'translateX(-50%) scale(0.82)' },
    '(max-height: 540px)': { top: '64px' },
  },
});

export const participants = style({
  position: 'absolute',
  left: 'clamp(24px, 4vw, 72px)',
  top: '104px',
  '@media': { '(max-width: 1180px)': { display: 'none' } },
});

export const document = style({
  position: 'absolute',
  right: 'clamp(16px, 4vw, 68px)',
  bottom: space[32],
  maxWidth: 'calc(100% - 32px)',
  display: 'flex',
  alignItems: 'center',
  gap: space[20],
  '@media': {
    '(max-height: 700px)': { bottom: space[16] },
    '(max-width: 800px)': { flexDirection: 'column', alignItems: 'flex-end' },
  },
});

export const guide = style({
  selectors: {
    'p&': {
      ...typography.bodySStrong,
      maxWidth: '100%',
      whiteSpace: 'normal',
      wordBreak: 'keep-all',
    },
    [`${document}[data-expanded=true] &`]: {
      alignSelf: 'flex-end',
      marginBottom: space[24],
    },
  },
  '@media': {
    '(max-width: 800px)': {
      selectors: { [`${document}[data-expanded=true] &`]: { marginBottom: 0 } },
    },
  },
});

globalStyle(`${document} .${peek.previewBox}`, {
  '@media': { '(max-height: 480px)': { display: 'none' } },
});

// 일반 대기실과 달리 튜토리얼에는 서류 위에 남겨둘 GNB가 없다.
export const detail = style({ vars: { [overlay.gnbHeight]: '0px' } });
globalStyle(`${detail} .${overlay.content}`, {
  minHeight: 0,
  '@media': {
    '(max-height: 740px)': { gap: space[16] },
    '(max-width: 700px)': { minHeight: '100%' },
  },
});
globalStyle(`${detail} dialog.${overlay.documentDialog}`, {
  '@media': { '(max-height: 740px)': { paddingBlock: space[20] } },
});

globalStyle(
  `${document} section.${peek.peek}, ${document} aside.${peek.card}`,
  {
    position: 'static',
    width: 'auto',
    height: 'auto',
  },
);
globalStyle(`${document} aside.${peek.card}`, {
  width: 'min(360px, calc(100vw - 32px))',
  '@media': {
    '(max-height: 700px)': { padding: space[16], gap: space[8] },
  },
});
