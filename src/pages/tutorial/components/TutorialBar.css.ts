import { globalStyle, style } from '@vanilla-extract/css';
import { placeholder } from '@/components/space/ScenePlaceholder.css';
import { root } from '@/components/space/SpaceShell.css';
import { color, radius, space, typography } from '@/styles/token';

const narrow = '(max-width: 640px)';
const compact = '(max-height: 610px), (max-width: 1100px)';

export const bar = style({
  position: 'fixed',
  zIndex: 101,
  top: '34px',
  right: '36px',
  display: 'flex',
  alignItems: 'center',
  gap: space[12],
  padding: space[16],
  borderRadius: radius[16],
  color: color.neutral[0],
  background: color.neutral[900],
  whiteSpace: 'nowrap',
  selectors: { '&[data-waiting=true]': { top: '104px' } },
  '@media': {
    '(max-width: 1600px)': {
      top: space[16],
      right: space[16],
      padding: space[12],
      selectors: { '&[data-waiting=true]': { top: space[16] } },
    },
    [narrow]: {
      left: space[12],
      right: space[12],
      top: space[12],
      gap: space[8],
      justifyContent: 'space-between',
    },
    '(max-height: 540px)': {
      top: space[8],
      paddingBlock: space[4],
      selectors: { '&[data-waiting=true]': { top: space[8] } },
    },
  },
});

// 3D 장면을 불러오기 전에는 튜토리얼 시안의 단색 배경을 사용한다.
globalStyle(`${bar} + .${root}`, { background: color.neutral[100] });
globalStyle(`${bar} + .${root} .${placeholder}`, { display: 'none' });

export const avatar = style({
  selectors: {
    'span&': {
      width: space[40],
      height: space[40],
      background: color.neutral[0],
    },
  },
  '@media': { [compact]: { display: 'none' } },
});

export const role = style({
  ...typography.title,
  margin: 0,
  '@media': { [compact]: { ...typography.bodySStrong } },
});

export const steps = style({
  ...typography.bodyM,
  display: 'flex',
  gap: space[8],
  margin: 0,
  marginLeft: space[8],
  paddingLeft: space[20],
  borderLeft: `1px solid ${color.neutral[700]}`,
  listStyle: 'none',
  color: color.neutral[400],
  '@media': {
    [compact]: { ...typography.bodySStrong, padding: 0, margin: 0, border: 0 },
  },
});

export const step = style({
  display: 'flex',
  alignItems: 'center',
  gap: space[4],
  selectors: {
    '&[data-done=true]': { color: color.neutral[300] },
    '&[aria-current]': {
      color: color.primary[400],
      fontWeight: typography.bodyMStrong.fontWeight,
    },
  },
  '@media': {
    [compact]: { selectors: { '&:not([aria-current])': { display: 'none' } } },
  },
});

export const chevron = style({
  color: color.neutral[600],
  marginRight: space[4],
  '@media': { [compact]: { display: 'none' } },
});

export const skip = style({
  selectors: {
    'button&': {
      minHeight: '36px',
      marginLeft: space[8],
      paddingInline: space[16],
      borderRadius: radius[12],
    },
  },
});
