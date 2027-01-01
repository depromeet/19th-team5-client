import { style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';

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

/* 원본 GIF의 상하 여백을 잘라 캐릭터와 꽃가루를 시안 위치에 맞춘다. */
export const illustration = style({
  display: 'block',
  width: '370px',
  maxWidth: '100%',
  height: '205px',
  marginInline: 'auto',
  objectFit: 'cover',
  objectPosition: 'center 62%',
});

export const resultDescription = style({
  textAlign: 'center',
  selectors: { 'p&': { color: color.neutral[500], lineHeight: '26px' } },
});
