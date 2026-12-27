import { globalStyle, style } from '@vanilla-extract/css';
import { stack } from '@/components/review/ReviewLayout.css';
import { color, radius, space, typography } from '@/styles/token';

const mobile = '(max-width: 760px)';
export const interviewees = style({
  display: 'grid',
  gap: space[40],
  marginTop: space[32],
});
export const interviewee = style({ display: 'grid', gap: space[8] });
export const profile = style({ display: 'grid', gap: '2px' });
export const count = style({ ...typography.bodySStrong });
export const memoOwner = style({
  ...typography.bodySStrong,
  color: color.neutral[700],
});
export const highlight = style({ color: color.primary[500] });
/* 면접권 지급 팝업(feedback-success-modal): 티켓 그래픽과 지급 내역 */
export const rewardContent = style({ display: 'grid', gap: space[24] });
export const rewardGraphic = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 173,
  borderRadius: 20,
  background:
    'radial-gradient(35.26% 51.1% at 50% 50%, rgba(211, 217, 251, 0.88) 0%, rgba(248, 249, 254, 0.88) 79.81%, rgba(255, 255, 255, 0.88) 100%)',
});
export const rewardInfo = style({
  display: 'grid',
  gap: space[12],
  margin: 0,
  padding: `${space[16]} ${space[24]}`,
  borderRadius: radius[12],
  background: color.neutral[25],
});
globalStyle(`${rewardInfo} dd`, { margin: 0 });
export const rewardRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[8],
  ...typography.bodyM,
  lineHeight: '24px',
  color: color.neutral[500],
});
export const rewardValue = style({
  ...typography.bodyMStrong,
  lineHeight: '24px',
  color: color.neutral[900],
});
export const rewardGained = style([rewardValue, { color: color.primary[500] }]);
export const fields = style({
  display: 'grid',
  gap: space[64],
  paddingTop: space[16],
  '@media': { [mobile]: { gap: space[32] } },
});
export const chips = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: space[8],
  marginBlock: space[8],
});
export const required = style({ color: color.danger[500] });
export const comment = style({ marginTop: space[8] });
globalStyle(`${comment} > div`, { height: '174px' });
export const memoList = style({
  display: 'grid',
  alignContent: 'start',
  gap: space[8],
  maxHeight: 432,
  overflowY: 'auto',
});
export const memo = style([
  stack,
  {
    padding: '12px 16px',
    borderRadius: radius[12],
    background: color.neutral[50],
  },
]);
export const memoText = style({
  ...typography.bodyS,
  color: color.neutral[700],
});
export const deadline = style({
  display: 'inline-flex',
  alignItems: 'center',
  background: color.danger[50],
  color: color.danger[500],
  borderRadius: radius.full,
  gap: space[4],
  padding: '2px 12px',
  ...typography.bodySStrong,
  fontVariantNumeric: 'tabular-nums',
});
