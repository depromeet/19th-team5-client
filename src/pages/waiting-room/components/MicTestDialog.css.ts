import { style } from '@vanilla-extract/css';
import { color, radius, space, typography } from '@/styles/token';

/** 장치 선택 목록이 모달 바깥에서도 잘리지 않도록 한다. */
export const dialog = style({
  maxWidth: `calc(100vw - 2 * ${space[16]})`,
  top: space[80],
  bottom: 0,
  height: 'fit-content',
  maxHeight: `calc(100dvh - ${space[80]} - 2 * ${space[16]})`,
  selectors: {
    'dialog&': { overflow: 'visible' },
    '&::backdrop': { background: `${color.neutral[900]}66` },
  },
  '@media': {
    '(max-height: 820px)': {
      selectors: { 'dialog&': { overflowY: 'auto' } },
    },
    '(max-width: 600px)': {
      top: 0,
      padding: space[24],
      maxHeight: `calc(100dvh - 2 * ${space[16]})`,
      selectors: { 'dialog&': { overflowY: 'auto' } },
    },
  },
});

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: space[24],
});

export const micBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: space[16],
  paddingTop: space[24],
  paddingInline: space[20],
  paddingBottom: space[20],
  borderRadius: radius[16],
  background: color.neutral[25],
  selectors: {
    '&[data-missing=true]': { gap: space[24] },
  },
});

/** 입력 중에는 파란빛, 목소리 확인 중에는 초록빛으로 상태를 구분한다. */
export const avatar = style({
  width: '140px',
  height: '140px',
  backgroundColor: color.neutral[0],
  selectors: {
    '&[data-playback="false"]': {
      boxShadow: `0 0 0 4px ${color.neutral[0]}, 0 0 24px 8px ${color.periwinkle[500]}99`,
    },
    [`${micBox}:has([data-state="playing"], [data-state="ended"]) &`]: {
      boxShadow: `0 0 0 4px ${color.neutral[0]}, 0 0 24px 8px ${color.success[400]}66`,
    },
  },
});

export const status = style({
  ...typography.bodySStrong,
  display: 'flex',
  alignItems: 'center',
  gap: space[8],
  margin: 0,
  color: color.neutral[900],
});

export const statusDot = style({
  width: space[8],
  height: space[8],
  borderRadius: radius.full,
  background: color.neutral[300],
  selectors: {
    '&[data-on="true"]': { background: color.success[500] },
  },
});

export const elapsed = style({
  color: color.neutral[500],
  fontVariantNumeric: 'tabular-nums',
});

export const waveGroup = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

export const wave = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: space[40],
});

export const helper = style({
  ...typography.caption,
  margin: 0,
  color: color.neutral[500],
  textAlign: 'center',
  wordBreak: 'keep-all',
  selectors: {
    '&[data-warning=true]': { color: color.danger[500] },
  },
});

/** Figma의 다이얼로그는 제목과 보조 문구를 가운데 정렬한다. */
export const centeredText = style({ textAlign: 'center' });
