import { globalStyle, style } from '@vanilla-extract/css';
import { color, space } from '@/styles/token';

/** HUD 위치는 Figma(1920×1080, GNB 80px 아래 기준) 값을 따른다. */
const sideInset = '68px';
const mobile = '(max-width: 700px)';
const shortScreen = '(max-height: 740px)';

export const notice = style({
  position: 'absolute',
  top: space[24],
  right: sideInset,
  '@media': {
    [mobile]: {
      right: space[16],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

export const upcoming = style({
  position: 'absolute',
  right: sideInset,
  bottom: space[48],
  '@media': {
    [mobile]: {
      right: space[16],
      bottom: space[80],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

/** 높이가 좁으면 알림과 예약 카드가 월드 채팅 위에서 함께 스크롤된다. */
export const interviewCards = style({
  display: 'contents',
  '@media': {
    [shortScreen]: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end',
      position: 'absolute',
      top: space[16],
      right: sideInset,
      maxWidth: `calc(100% - 2 * ${space[16]})`,
      maxHeight: `calc(100% - ${space[16]} - ${space[80]})`,
      gap: space[12],
      overflowY: 'auto',
      overscrollBehaviorY: 'contain',
    },
    [`${shortScreen} and ${mobile}`]: { right: space[16] },
  },
});

globalStyle(`${interviewCards} > :is(${notice}, ${upcoming})`, {
  '@media': {
    [shortScreen]: { position: 'static', flexShrink: 0, maxWidth: '100%' },
  },
});

export const worldChat = style({
  position: 'absolute',
  left: sideInset,
  bottom: space[32],
  '@media': {
    [mobile]: {
      left: space[16],
      bottom: space[12],
      maxWidth: `calc(100% - 2 * ${space[16]})`,
    },
  },
});

/**
 * 키오스크 사용 안내의 기본 위치(Figma). 3D 씬이 키오스크 위 좌표를 알려주면 그 위 24px로 옮겨 가고,
 * 씬을 불러오는 중이거나 3D를 쓸 수 없을 때만 이 자리에 있다.
 */
export const kioskPrompt = style({
  position: 'absolute',
  top: '380px',
  left: '560px',
  '@media': {
    '(max-width: 800px)': {
      top: '52%',
      left: '50%',
      transform: 'translateX(-50%)',
    },
  },
});

export const float = style({
  position: 'absolute',
  zIndex: 2,
  right: 'clamp(16px,4vw,68px)',
  bottom: 32,
  maxWidth: 'calc(100% - 32px)',
  maxHeight: 'calc(100% - 48px)',
  padding: 5,
  '@media': {
    '(max-width:700px)': { bottom: 76, maxHeight: 'calc(100% - 94px)' },
    '(max-height:550px)': { overflowY: 'auto' },
  },
});
export const clock = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  margin: '10px 5px 0 0',
  cursor: 'pointer',
  width: 52,
  height: 52,
  border: 0,
  borderRadius: 16,
  color: color.primary[500],
  background: color.primary[500],
});
export const badge = style({
  position: 'absolute',
  right: -4,
  top: -8,
  minWidth: 14,
  minHeight: 14,
  paddingInline: 3,
  border: '2px solid white',
  borderRadius: 24,
  background: '#d63550',
  color: 'white',
  fontWeight: 700,
});
export const status = style({
  padding: 16,
  background: 'white',
  borderRadius: 16,
});
export const bookingDialog = style({
  width: 'min(820px, 94vw)',
  maxHeight: '85dvh',
  overflowY: 'auto',
});
export const roleGrid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))',
  gap: 16,
});
export const sceneError = style({
  position: 'absolute',
  left: 16,
  top: 16,
  maxWidth: 'min(360px, 85vw)',
  background: 'white',
  borderRadius: 12,
  padding: 12,
  color: color.neutral[700],
});
export const tour = style({
  width: 'min(330px,90vw)',
  position: 'fixed',
  padding: 20,
  margin: 'auto',
});

export const roleCard = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  minHeight: 110,
  padding: space[16],
  borderRadius: 16,
  border: '1px solid #dfe4ef',
  background: 'white',
  color: color.neutral[800],
  cursor: 'pointer',
  fontWeight: 700,
  ':hover': { background: color.primary[50], borderColor: color.primary[500] },
});

export const tourTarget = style({
  outline: '3px solid white',
  outlineOffset: 3,
});
