import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import * as floating from '@/components/common/FloatingCard.css';
import * as mic from '@/components/common/MicButton.css';
import * as area from '@/components/common/TextArea.css';
import * as document from '@/components/interview/DocumentOverlay.css';
import * as memo from '@/pages/interview-room/components/MemoEditor.css';
import { color } from '@/styles/token';

// 버튼 외곽의 빛과 표면의 반사를 분리해 클릭 영역과 키보드 포커스를 유지한다.
const ring = `0 0 0 2px ${color.primary[400]}, 0 0 8px ${color.primary[500]}44`;
const glow = keyframes({
  '0%, 100%': { boxShadow: ring },
  '48%': {
    boxShadow: `0 0 0 4px ${color.primary[300]}, 0 0 20px 5px ${color.primary[500]}70`,
  },
});
const shine = keyframes({
  '0%, 12%': { backgroundPosition: '120% 0' },
  '72%, 100%': { backgroundPosition: '-20% 0' },
});

export const action = style({});
export const documents = style({});
export const detail = style({});
export const microphone = style({});
export const candidates = style({});
export const save = style({});
export const input = style({});

const target = `:is(
  button.${action},
  .${documents} button[aria-expanded="false"],
  .${documents} .${floating.footer} > button,
  .${detail} .${document.backButton},
  .${microphone} .${mic.button},
  .${candidates} input:enabled + span,
  .${input} .${area.box}:not(:focus-within),
  .${save} .${memo.saveButton}
):not(:disabled, [hidden])`;

const motion = '(prefers-reduced-motion: no-preference)';
// 선택 전 탭은 기본 밑줄 대신 버튼 전체에 빛이 지나간다.
globalStyle(`button.${action}[role="tab"]::after`, {
  '@media': { [motion]: { visibility: 'visible', height: 'auto', inset: 0 } },
});
globalStyle(target, {
  position: 'relative',
  boxShadow: ring,
  '@media': { [motion]: { animation: `${glow} 1.9s ease-in-out infinite` } },
});
globalStyle(`${target}::after`, {
  '@media': {
    [motion]: {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderRadius: 'inherit',
      pointerEvents: 'none',
      background: `linear-gradient(110deg, transparent 38%, ${color.neutral[0]}77 50%, transparent 62%) no-repeat`,
      backgroundSize: '300% 100%',
      animation: `${shine} 1.9s ease-in-out infinite`,
    },
  },
});
