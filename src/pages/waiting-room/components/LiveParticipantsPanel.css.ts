import { style } from '@vanilla-extract/css';
import { hudShadow } from '@/pages/interview-room/components/Hud.css';
import { color, radius, space, typography } from '@/styles/token';

/** Figma(면접자 UT 수정안): 320px 폭, 줄 간격 60px. 대기실 참가자 목록과 같은 틀이다. */
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  boxSizing: 'border-box',
  width: '320px',
  padding: space[16],
  borderRadius: radius[24],
  background: color.neutral[0],
  boxShadow: hudShadow,
});

export const header = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[8],
  paddingTop: space[4],
  paddingBottom: space[8],
  paddingInline: space[8],
});

export const title = style({
  font: 'inherit',
  margin: 0,
  color: color.neutral[500],
});

export const count = style({ color: color.neutral[900] });

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const participant = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  padding: space[8],
});

export const avatar = style({
  width: space[32],
  height: space[32],
});

export const text = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minWidth: 0,
});

export const name = style({
  ...typography.bodySStrong,
  color: color.neutral[900],
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const role = style({
  ...typography.caption,
  color: color.neutral[500],
});

export const mic = style({
  flexShrink: 0,
  color: color.neutral[400],
  selectors: { '&[data-speaking=true]': { color: color.danger[500] } },
});
