import type { InterviewRole } from '@/types/interview/interview';

export const minute = 60_000;
export const preparationLeadTime = 60 * minute;
export const waitingRoomLeadTime = 15 * minute;
export const seatsPerRole = 2;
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

export function canPrepareQuestions(
  role: InterviewRole,
  startsAt: number,
  now: number,
) {
  const remaining = startsAt - now;
  return (
    role === 'interviewer' &&
    remaining <= preparationLeadTime &&
    remaining > waitingRoomLeadTime
  );
}

export function seoulDayStart(timestamp: number) {
  return Math.floor((timestamp + seoulOffset) / day) * day - seoulOffset;
}
