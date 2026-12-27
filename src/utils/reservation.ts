import type { InterviewRole } from '@/types/interview/interview';
import type {
  InterviewRoom,
  Reservation,
  RoomRequest,
  RoomRequestDraft,
} from '@/types/reservation';

export const minute = 60_000;
export const preparationLeadTime = 60 * minute;
export const waitingRoomLeadTime = 15 * minute;
/** 실제 회원 예약의 startsAt(대기실 오픈)부터 면접 시작까지. */
export const memberWaitingRoomDuration = 20 * minute;
export const interviewDuration = 30 * minute;
export const seatsPerRole = 2;
const day = 24 * 60 * minute;
const seoulOffset = 9 * 60 * minute;
export const weeklyRequestLimit = 2;
export const reasonLimit = 100;
export const requestHours = [10, 14, 18, 20, 22];
export const requestJobs = ['디자인', '개발', '기획', '직무 무관'];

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

export function reservationPhase(startsAt: number, now: number) {
  const remaining = startsAt - now;
  if (remaining <= 0) return 'started';
  if (remaining <= waitingRoomLeadTime) return 'open';
  if (remaining <= preparationLeadTime) return 'locked';
  return 'reserved';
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

export function isRoomConfirmed(room: InterviewRoom) {
  return room.seats.interviewee === 0 && room.seats.interviewer === 0;
}

export function canManageReservation(room: InterviewRoom, now: number) {
  return (
    reservationPhase(room.startsAt, now) === 'reserved' &&
    !isRoomConfirmed(room)
  );
}

export function canChangeReservationRole(
  room: InterviewRoom,
  role: InterviewRole,
  now: number,
) {
  return (
    canManageReservation(room, now) &&
    room.seats[role === 'interviewee' ? 'interviewer' : 'interviewee'] > 0
  );
}

export function missingInterviewers(room: InterviewRoom, now: number) {
  return room.startsAt <= now && room.seats.interviewer === seatsPerRole;
}

export function upcomingBookings(
  rooms: InterviewRoom[],
  reservations: Reservation[],
  now: number,
) {
  return rooms
    .flatMap((room) => {
      const booking = reservations.find((item) => item.roomId === room.id);
      return booking && room.startsAt > now
        ? [{ room, role: booking.role }]
        : [];
    })
    .sort((a, b) => a.room.startsAt - b.room.startsAt);
}

export function hourLabel(hour: number) {
  return `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}시`;
}

export function formatRoomTimeLabel(timestamp: number) {
  const [hour, minutes] = formatRoomTime(timestamp).split(':').map(Number);
  return `${hourLabel(hour)}${minutes ? ` ${minutes}분` : ''}`;
}

export function seoulDayStart(timestamp: number) {
  return Math.floor((timestamp + seoulOffset) / day) * day - seoulOffset;
}

function requestWeekStart(timestamp: number) {
  const weekday = new Date(timestamp + seoulOffset).getUTCDay();
  return seoulDayStart(timestamp) - ((weekday + 6) % 7) * day;
}

export function nextRequestWeek(timestamp: number) {
  return requestWeekStart(timestamp) + 7 * day;
}

export function remainingRequests(requests: RoomRequest[], now: number) {
  const start = requestWeekStart(now);
  return Math.max(
    0,
    weeklyRequestLimit -
      requests.filter(
        (request) => requestWeekStart(request.submittedAt) === start,
      ).length,
  );
}

export function validRoomRequest(draft: RoomRequestDraft) {
  return Boolean(
    draft.title.trim() &&
      draft.hour !== null &&
      requestHours.includes(draft.hour) &&
      requestJobs.includes(draft.job) &&
      draft.reason.trim() &&
      draft.reason.length <= reasonLimit,
  );
}
