export const minute = 60_000;
export const preparationLeadTime = 60 * minute;
/** 실제 회원 예약의 startsAt(대기실 오픈)부터 면접 시작까지. */
export const memberWaitingRoomDuration = 20 * minute;
export const interviewDuration = 30 * minute;
const day = 24 * 60 * minute;
const seoulOffset = 9 * 60 * minute;

const date = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
});
export function recordDate(time: number) {
  return date.format(time).replaceAll('. ', '.').replace('.(', ' (');
}

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
});
const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function formatRoomDate(timestamp: number) {
  return dateFormat.format(timestamp);
}

export function formatRoomTime(timestamp: number) {
  return timeFormat.format(timestamp);
}

export function seoulDayStart(timestamp: number) {
  return Math.floor((timestamp + seoulOffset) / day) * day - seoulOffset;
}
