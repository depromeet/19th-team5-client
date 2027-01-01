import type { MouseEvent } from 'react';
import { type MiddlewareFunction, replace } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  listReservations,
  type MemberReservation,
} from '@/apis/reservationApi';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import { applyFinishedInterviews } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  activeMemberBookings,
  memberBookingState,
} from '@/utils/memberBooking';

// 확인한 퇴장 한 번만 통과시킨다. 다른 탭, 새로고침, 다음 탐색까지 허용하지 않는다.
let exitTarget: string | undefined;

function allowExit(target: string, event?: MouseEvent<HTMLAnchorElement>) {
  if (
    event &&
    (event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey)
  )
    return;
  exitTarget = target;
}

export function allowLobbyExit(event?: MouseEvent<HTMLAnchorElement>) {
  allowExit(interviewPaths.lobbyHome, event);
}

export function allowScheduleExit(event?: MouseEvent<HTMLAnchorElement>) {
  allowExit(myPagePaths.schedule, event);
}

// 이 탭에서 입장 거부·중복 탭으로 닫힌 예약을 자동으로 다시 열지 않는다.
// 참석 여부를 저장소로 판단하지 않는다. 서버가 반환한 현재 회원의 예약만 후보가 된다.
function bookingKey({ id, room }: MemberReservation) {
  return [id, room.id].join(':');
}

const lastRoomKey = 'moing:last-regular-booking';
const skipKey = 'moing:stop-auto-rejoin';
function readKey(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function rememberRoomAccess(
  booking: MemberReservation,
  joined: boolean,
) {
  const state = memberBookingState(booking, Date.now());
  if (state.free || state.demo || !state.canEnter) return;
  const key = bookingKey(booking);
  try {
    if (joined) {
      sessionStorage.setItem(lastRoomKey, key);
      if (readKey(skipKey) === key) sessionStorage.removeItem(skipKey);
    } else {
      sessionStorage.setItem(skipKey, key);
    }
  } catch {
    // 저장소가 비활성화된 경우에는 예약 응답만 사용한다.
  }
}

function roomTarget(bookings: MemberReservation[]) {
  const now = Date.now();
  const skip = readKey(skipKey);
  const last = readKey(lastRoomKey);
  const active = activeMemberBookings(applyFinishedInterviews(bookings), now);
  const eligible = active.filter((item) => {
    const { free, demo, canEnter } = memberBookingState(item, now);
    return !free && !demo && canEnter && bookingKey(item) !== skip;
  });
  const booking =
    eligible.find((item) => bookingKey(item) === last) ??
    eligible.find((item) => item.status === 'ATTENDED') ??
    eligible[0];
  if (!booking) return;

  // 대기실과 면접실의 실제 단계는 재입장 후 interview.state로 결정한다.
  return interviewPaths.waitingRoom(String(booking.room.id));
}

export class ReservationLookupError extends Error {}

function isTemporaryFailure(error: unknown) {
  const { status } = getApiErrorInfo(error);
  return (
    status === undefined || status === 408 || status === 429 || status >= 500
  );
}

export const interviewRoomMiddleware: MiddlewareFunction = async ({
  url,
  request,
}) => {
  const exit = exitTarget;
  exitTarget = undefined;
  const { email } = useAuthStore.getState();
  if (!email || url.pathname === exit) return;
  const queryKey = ['reservations', email];
  const cached = queryClient.getQueryData<MemberReservation[]>(queryKey);
  if (cached && roomTarget(cached) === url.pathname) return;

  const isCurrent = () =>
    !request.signal.aborted && useAuthStore.getState().email === email;
  let bookings: MemberReservation[];
  try {
    bookings = await queryClient.fetchQuery({
      queryKey,
      networkMode: 'always',
      queryFn: ({ signal }) => listReservations(signal),
      retry: (count, error) =>
        count < 2 &&
        isCurrent() &&
        !(cached && roomTarget(cached)) &&
        isTemporaryFailure(error),
      retryDelay: (count) => 1000 * 2 ** count,
    });
  } catch (error) {
    if (!isCurrent()) return;
    bookings = cached ?? [];
    if (!roomTarget(bookings) && isTemporaryFailure(error))
      throw new ReservationLookupError();
  }
  if (!isCurrent()) return;

  const target = roomTarget(bookings);
  if (target && url.pathname !== target) throw replace(target);
};
