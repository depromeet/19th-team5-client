import { style } from '@vanilla-extract/css';
import { space } from '@/styles/token';

/**
 * 아바타는 머리부터 허리까지만 보이게 자른다.
 * Figma: 312×205 영역, 머리 위 여백 40px, 캐릭터 폭 약 120px
 */
export const avatar = style({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-start',
  boxSizing: 'border-box',
  height: '205px',
  paddingTop: space[40],
  overflow: 'hidden',
});

export const avatarImage = style({
  display: 'block',
  width: '120px',
  height: 'auto',
});

/** 면접 완료 그림(480×316)을 Figma의 312×205 칸에 맞춰 가운데에 둔다. */
export const illustration = style({
  display: 'block',
  width: '312px',
  height: '205px',
  marginInline: 'auto',
  objectFit: 'contain',
});

/** Figma의 다이얼로그는 제목과 보조 문구를 가운데 정렬한다. */
export const centeredText = style({ textAlign: 'center' });
