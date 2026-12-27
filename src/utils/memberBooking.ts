import type { MemberReservation } from '@/apis/reservationApi';
import type { Room } from '@/apis/roomApi';
import { isDemoRoom } from '@/constants/demoRoom';
import {
  memberWaitingRoomDuration,
  minute,
  preparationLeadTime,
} from './reservation';

export function roomTimestamp(value: string | null | undefined) {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : undefined;
}

export function isOnDemand(room: Pick<Room, 'scheduleType'>) {
  return room.scheduleType === 'ON_DEMAND';
}
export function isLegacyDemo(room: Pick<Room, 'id' | 'scheduleType'>) {
  return !isOnDemand(room) && isDemoRoom(room.id);
}

export function canBookMemberRoom(room: Room, now: number) {
  const starts = roomTimestamp(room.startsAt);
  return (
    room.status === 'OPEN' &&
    (isOnDemand(room) ||
      (starts !== undefined && starts - now > preparationLeadTime))
  );
}

/** 출석 상태와 방 진행 상태는 별개다. 최종 입장 권한은 서버가 검사한다. */
export function memberBookingState(booking: MemberReservation, now: number) {
  const { room, status } = booking;
  const free = isOnDemand(room);
  const demo = isLegacyDemo(room);
  const start = roomTimestamp(room.startsAt);
  const end = roomTimestamp(room.endsAt);
  const opens = roomTimestamp(booking.waitingRoomOpensAt);
  const cancelUntil = roomTimestamp(booking.cancelableUntil);
  const terminal = room.status === 'CANCELED' || room.status === 'FINISHED';
  const active =
    !terminal &&
    (status === 'RESERVED' || status === 'ATTENDED') &&
    (demo ||
      (free ? end === undefined || now < end : end !== undefined && now < end));
  const interviewStart =
    !free && !demo && start !== undefined
      ? start + memberWaitingRoomDuration
      : undefined;
  const inProgress =
    active &&
    (room.status === 'IN_PROGRESS' ||
      (interviewStart !== undefined && now >= interviewStart));
  const canEnter =
    active &&
    (free ||
      demo ||
      (opens !== undefined &&
        now >= opens &&
        (status === 'ATTENDED' || now < opens + 10 * minute)));
  const canCancel =
    active &&
    (free
      ? room.status === 'OPEN'
      : status === 'RESERVED' &&
        cancelUntil !== undefined &&
        now < cancelUntil);
  return {
    free,
    demo,
    start,
    end,
    opens,
    cancelUntil,
    interviewStart,
    active,
    inProgress,
    canEnter,
    canCancel,
    canPrepare: active && !inProgress && booking.role === 'INTERVIEWER',
    entryLabel:
      status === 'ATTENDED'
        ? '재입장'
        : inProgress
          ? '면접방 입장'
          : '대기실 입장',
  };
}

/** 현재 입장 가능한 방을 미래 예약보다 먼저 표시한다. */
export function activeMemberBookings(
  bookings: readonly MemberReservation[],
  now: number,
) {
  return bookings
    .filter((booking) => memberBookingState(booking, now).active)
    .sort((a, b) => {
      const first = memberBookingState(a, now);
      const second = memberBookingState(b, now);
      return (
        Number(first.demo) - Number(second.demo) ||
        Number(second.canEnter) - Number(first.canEnter) ||
        Number(first.free) - Number(second.free) ||
        (first.start ?? first.opens ?? 0) -
          (second.start ?? second.opens ?? 0) ||
        a.id - b.id
      );
    });
}
