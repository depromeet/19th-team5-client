import { style } from '@vanilla-extract/css';
import { button } from '@/components/common/Button.css';
import {
  content,
  iconBadge,
  label,
} from '@/components/common/FloatingCard.css';
import { color, radius, space, typography } from '@/styles/token';

/** Figma의 예약 카드는 본문과 버튼 사이 간격이 12px로 알림 카드(16px)보다 좁다. */
export const upcomingCard = style({
  selectors: {
    'aside&': { gap: space[12] },
  },
});

export const upcomingContent = style([content, { gap: space[12] }]);

export const upcomingHeader = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
});

export const clockToggle = style({
  selectors: {
    'button&': {
      isolation: 'isolate',
      width: space[80],
      height: space[80],
      borderRadius: radius[16],
      padding: 0,
      boxShadow: `0 8px 28px ${color.neutral[900]}29`,
    },
  },
  '@media': {
    '(max-height: 740px)': {
      selectors: {
        'button&': { margin: space[12], position: 'relative', inset: 'auto' },
      },
    },
  },
});
export const clockFace = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  height: space[80],
});
export const clockBadge = style({
  ...typography.bodySStrong,
  position: 'absolute',
  top: `-${space[12]}`,
  right: `-${space[12]}`,
  padding: `${space[4]} ${space[8]}`,
  border: `2px solid ${color.neutral[0]}`,
  borderRadius: radius.full,
  background: color.danger[500],
  color: color.neutral[0],
  fontVariantNumeric: 'tabular-nums',
});

export const reservationsLink = style([
  label,
  {
    textDecoration: 'none',
    selectors: { '&:hover': { textDecoration: 'underline' } },
  },
]);

export const bookingLink = style([
  button({ display: 'block' }),
  {
    textDecoration: 'none',
    selectors: { 'a&': { background: color.primary[500] } },
  },
]);

export const upcomingIcon = style([
  iconBadge,
  {
    borderRadius: '10px',
    background: color.primary[50],
    color: color.primary[500],
  },
]);

export const countdown = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[8],
  paddingTop: space[12],
  paddingBottom: space[16],
  paddingInline: space[16],
  borderRadius: radius[12],
  background: color.neutral[50],
});

export const countdownRow = style({
  ...typography.caption,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  margin: 0,
  color: color.neutral[600],
});

export const countdownValue = style({
  ...typography.bodySStrong,
  color: color.primary[500],
  fontVariantNumeric: 'tabular-nums',
});

export const track = style({
  height: '6px',
  overflow: 'hidden',
  borderRadius: '3px',
  background: color.neutral[200],
});

export const fill = style({
  height: '100%',
  borderRadius: '3px',
  background: `linear-gradient(90deg, ${color.periwinkle[500]}, ${color.sky[600]})`,
  transition: 'width 1s linear',
});
