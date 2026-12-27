import { globalStyle, style } from '@vanilla-extract/css';
import { hudShadow } from '@/pages/interview-room/components/Hud.css';
import { color, radius, space, typography } from '@/styles/token';

/** 면접자 면접방에서 하단 독(bottom 24px · 높이 72px) 바로 위에 음성 상태를 띄운다. */
export const hud = style({
  position: 'absolute',
  bottom: '112px',
  left: '50%',
  zIndex: 1,
  selectors: {
    '&[data-above-sheet=true]': {
      bottom: 'auto',
      top: space[24],
      left: 'auto',
      right: space[24],
      transform: 'none',
    },
  },

  pointerEvents: 'none',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[8],
  transform: 'translateX(-50%)',
});

export const notice = style({
  ...typography.bodySStrong,
  margin: 0,
  paddingBlock: space[8],
  paddingInline: space[16],
  borderRadius: radius.full,
  background: color.neutral[0],
  color: color.neutral[700],
  boxShadow: hudShadow,
  whiteSpace: 'nowrap',
});

globalStyle(`${hud} button`, { pointerEvents: 'auto' });

export const inline = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: space[8],
});
