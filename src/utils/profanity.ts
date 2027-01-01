import Filter from 'badwords-ko';

let filter: Filter | undefined;

/**
 * 공용 금칙어 사전에 걸리는 표현이 있는지 본다.
 * 월드 채팅은 서버가 금칙어를 거르지 않으므로(ADR-0060) 보내기 전에 화면에서 막는다.
 */
export function hasProfanity(text: string) {
  filter ??= new Filter({ list: ['멍청이'] });
  return filter.isProfane(text.normalize('NFC'));
}
