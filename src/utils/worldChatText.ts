import { hasProfanity } from './profanity';

export const chatTextLimit = 200;

let segmenter: Intl.Segmenter | undefined;

/** 화면에 보이는 글자 수. 이모지도 1자로 센다(COM-02). */
export function countVisibleText(text: string) {
  segmenter ??= new Intl.Segmenter('ko', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text)).length;
}

/** 서버는 제어 문자(줄바꿈·탭 등)를 받지 않는다. 붙여 넣은 제어 문자는 띄어쓰기로 바꾼다. */
export function toSingleLineChat(text: string) {
  return text.replace(/\p{Cc}+/gu, ' ');
}

/** 보내기 전에 막을 메시지면 안내 문구를 돌려준다. */
export function getChatTextError(text: string) {
  if (countVisibleText(text) > chatTextLimit)
    return `메시지는 ${chatTextLimit}자까지 보낼 수 있어요.`;
  if (hasProfanity(text)) return '부적절한 표현이 포함되어 있어요.';
}
