import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { mobile } from './QuestionSheetLayout.css';

export const sheet = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[32],
  width: '100%',
  maxWidth: '1224px',
  height: '100%',
  minHeight: '640px',
  marginInline: 'auto',
  '@media': {
    [mobile]: { height: 'auto', minHeight: '100%', gap: space[16] },
  },
});

export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
});

export const title = style({
  ...typography.h1,
  margin: 0,
  color: color.neutral[900],
  '@media': { [mobile]: typography.h2 },
});

export const timerGroup = style({
  ...typography.caption,
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  color: color.neutral[900],
  padding: space[4],
  paddingLeft: space[20],
  borderRadius: radius.full,
  background: color.neutral[0],
  border: `1px solid ${color.primary[200]}`,
  boxShadow: `0 0 12px ${color.primary[300]}66`,
});

/** Figma의 다이얼로그는 제목과 보조 문구를 가운데 정렬한다. */
export const centeredText = style({ textAlign: 'center' });

export const timer = style({
  background: `linear-gradient(90deg, ${color.primary[700]}, ${color.primary[500]})`,
});
export const nextAvatar = style({
  width: space[32],
  height: space[32],
  backgroundSize: '101.36px 50.69px',
  backgroundPosition: '-4.66px -6px',
});
