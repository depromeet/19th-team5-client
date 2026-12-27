import { globalStyle, style } from '@vanilla-extract/css';
import * as card from '@/components/common/FloatingCard.css';
import * as overlay from '@/components/interview/DocumentOverlay.css';
import * as peek from '@/pages/waiting-room/components/DocumentPeek.css';
import * as preview from '@/pages/waiting-room/components/InterviewerQuestionPeek.css';
import * as panel from '@/pages/waiting-room/components/LiveParticipantsPanel.css';
import { color, space, typography } from '@/styles/token';

export const timer = style({ alignSelf: 'center' });

export const status = style({
  position: 'absolute',
  left: '50%',
  top: '104px',
  transform: 'translateX(-50%)',
  '@media': {
    '(max-width: 480px)': { transform: 'translateX(-50%) scale(0.77)' },
    '(max-height: 540px)': { top: '64px' },
    '(max-height: 360px)': { transform: 'translateX(-50%) scale(0.8)' },
  },
});

export const statusWithDocument = style([
  status,
  {
    '@media': {
      '(max-width: 767px) and (max-height: 620px)': { visibility: 'hidden' },
      '(min-width: 960px) and (max-width: 1440px) and (max-height: 720px)': {
        left: 'calc((100% - 520px) / 2)',
      },
      '(min-width: 768px) and (max-height: 610px)': {
        left: 'calc((100% - 408px) / 2)',
        top: '64px',
        transform: 'translateX(-50%) scale(0.88)',
      },
    },
  },
]);

export const statusWithPrompt = style([
  status,
  { '@media': { '(max-height: 420px)': { visibility: 'hidden' } } },
]);

export const previewPrompt = style({
  '@media': { '(max-width: 960px), (max-height: 610px)': { display: 'none' } },
});

export const participants = style([
  panel.panel,
  {
    position: 'absolute',
    left: 'clamp(24px, 5.625vw, 108px)',
    top: '78px',
    '@media': {
      '(max-width: 1180px), (max-width: 1440px) and (max-height: 720px)': {
        display: 'none',
      },
    },
  },
]);
globalStyle(`${participants} .${panel.avatar}`, { background: 'transparent' });
globalStyle(`${participants} .${panel.text}`, { gap: space[4] });
globalStyle(`${participants} .${panel.list}`, { gap: space[8] });
globalStyle(`${participants} .${panel.avatar} img`, {
  transform: 'scale(1.06)',
});

export const mic = style({
  position: 'absolute',
  left: '50%',
  bottom: space[32],
  transform: 'translateX(-50%)',
  '@media': { '(max-width: 767px), (max-height: 480px)': { display: 'none' } },
});

export const document = style({
  position: 'absolute',
  right: 'clamp(16px, 3.54vw, 68px)',
  bottom: space[32],
  maxWidth: 'calc(100% - 32px)',
  '@media': { '(max-height: 700px)': { bottom: space[16] } },
});

globalStyle(`${document} .${peek.questionCounts}`, {
  background: `${color.sky[300]}21`,
  color: color.neutral[500],
  paddingTop: space[12],
  '@media': {
    '(max-height: 540px) and (max-width: 767px)': { display: 'none' },
  },
});
globalStyle(`${document} .${peek.questionCounts} dd`, {
  ...typography.bodySStrong,
});
globalStyle(
  `${document} section:not(.${preview.root}) .${peek.questionCounts} dd`,
  {
    color: color.periwinkle[700],
  },
);
globalStyle(`${document} .${peek.header} button`, {
  width: space[16],
  height: space[16],
  fontSize: space[16],
  margin: 0,
});
globalStyle(`${document} .${card.content}`, { gap: space[12] });
globalStyle(`${document} .${peek.header}`, { gap: space[8] });
globalStyle(`${document} .${peek.iconBadge}`, {
  borderRadius: '10px',
});
globalStyle(`${document} .${card.titleGroup}`, { gap: space[4] });
globalStyle(`${document} .${card.label}, ${document} .${card.description}`, {
  color: color.neutral[500],
});
globalStyle(`${document} .${card.description}`, { lineHeight: '26px' });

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
  gap: space[12],
  '@media': {
    '(max-height: 700px)': { padding: space[16], gap: space[8] },
    '(max-height: 460px)': { padding: space[12], gap: space[4] },
    '(min-width: 500px) and (max-width: 767px) and (max-height: 610px)': {
      width: 'calc(50vw - 28px)',
    },
  },
});
globalStyle(`${document} .${card.title}`, {
  '@media': { '(max-height: 610px)': { ...typography.title } },
});
