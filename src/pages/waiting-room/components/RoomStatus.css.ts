import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';
import { hudShadow } from './Hud.css';

const compact = '(max-width: 1360px)';
const edgeLight = `conic-gradient(from var(--room-status-light-angle, -45deg),
  ${color.primary[500]} 0deg 12deg, transparent 50deg 130deg,
  ${color.periwinkle[500]} 170deg 190deg, transparent 230deg 310deg,
  ${color.primary[500]} 348deg 360deg)`;

export const status = style({
  isolation: 'isolate',
  display: 'inline-flex',
  width: 'max-content',
  alignItems: 'center',
  gap: space[12],
  margin: 0,
  paddingBlock: `calc(${space[12]} - 2px)`,
  paddingInline: `calc(${space[24]} - 2px) calc(${space[12]} - 2px)`,
  border: `2px solid ${color.primary[200]}`,
  borderRadius: radius.full,
  background: color.neutral[0],
  boxShadow: hudShadow,
  whiteSpace: 'nowrap',
  '@media': {
    '(min-width: 1361px)': {
      selectors: {
        '&:has([role="timer"])': {
          minWidth: '433px',
          justifyContent: 'space-between',
        },
      },
    },
    [compact]: { gap: space[8], paddingLeft: space[16] },
    '(max-width: 420px)': {
      padding: space[4],
      paddingLeft: space[8],
      gap: space[4],
    },
  },
});

/** 가는 반사광과 확산광을 겹치되, 글자와 타이머 위로 빛이 번지지 않게 한다. */
export const light = style({
  position: 'absolute',
  inset: '-2px',
  zIndex: -1,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  opacity: 'var(--room-status-light-intensity, 0.45)',
  filter: `drop-shadow(0 0 4px ${color.primary[500]}80) drop-shadow(0 0 8px ${color.periwinkle[500]}40)`,
  selectors: {
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      border: '2px solid transparent',
      borderRadius: 'inherit',
      background: `${edgeLight} border-box`,
      mask: 'linear-gradient(white, white) padding-box, linear-gradient(white, white)',
      maskComposite: 'exclude',
    },
  },
});

export const statusTitle = style({
  ...typography.bodyLStrong,
  margin: 0,
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[4],
  color: color.neutral[900],
  '@media': {
    [compact]: { ...typography.bodyMStrong },
    '(max-width: 420px)': { ...typography.bodySStrong },
  },
});

export const infoIcon = style({
  flexShrink: 0,
  color: color.neutral[500],
  '@media': { '(max-width: 340px)': { display: 'none' } },
});

export const timer = style({
  selectors: {
    'div&': {
      ...typography.bodyLStrong,
      padding: `${space[8]} ${space[12]}`,
      background: `linear-gradient(90deg, ${color.primary[700]}, ${color.primary[500]})`,
    },
  },
  '@media': {
    [compact]: {
      selectors: { 'div&': { ...typography.bodyMStrong } },
    },
    '(max-width: 420px)': {
      selectors: { 'div&': { ...typography.bodySStrong, padding: space[8] } },
    },
  },
});
