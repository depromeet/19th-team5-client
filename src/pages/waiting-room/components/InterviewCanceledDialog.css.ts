import { style } from '@vanilla-extract/css';
import { color, fontWeight, radius, space, typography } from '@/styles/token';

export const centeredText = style({ textAlign: 'center' });

/** Figma: 돌려받은 면접권과 지금 면접권을 한 줄씩 보여 주는 정보 상자 */
export const tickets = style({
  ...typography.bodyM,
  display: 'grid',
  gap: space[12],
  margin: 0,
  paddingBlock: space[16],
  paddingInline: space[24],
  borderRadius: radius[12],
  background: color.neutral[25],
  color: color.neutral[500],
});

export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space[12],
});

const value = style({ margin: 0, fontWeight: fontWeight.semibold });

export const refund = style([value, { color: color.primary[500] }]);

export const balance = style([value, { color: color.neutral[900] }]);

/** 링크로 그린 버튼에 밑줄이 생기지 않게 한다. */
export const action = style({ textDecoration: 'none' });
