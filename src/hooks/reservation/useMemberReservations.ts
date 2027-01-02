import { useQuery } from '@tanstack/react-query';
import { getMember } from '@/apis/memberApi';
import {
  listReservations,
  type MemberReservation,
} from '@/apis/reservationApi';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  isLegacyDemo,
  isOnDemand,
  memberBookingState,
} from '@/utils/memberBooking';

// 서버 #244 반영 전까지 같은 브라우저의 새 탭에서도 마지막 조기 종료 신호를 적용한다.
const lastFinishedKey = 'moing:last-finished-booking';
function bookingIdentity({ id, room }: MemberReservation) {
  return `${room.id}:${id}:${room.endsAt}`;
}

export function rememberFinishedInterview(booking: MemberReservation) {
  const { room } = booking;
  if (
    isOnDemand(room) ||
    isLegacyDemo(room) ||
    room.status === 'FINISHED' ||
    room.status === 'CANCELED'
  )
    return;
  const finished = bookingIdentity(booking);
  try {
    localStorage.setItem(lastFinishedKey, finished);
  } catch {
    // 저장소가 차단되어도 현재 탭의 예약 캐시는 갱신한다.
  }
  queryClient.setQueriesData<MemberReservation[]>(
    { queryKey: ['reservations', useAuthStore.getState().email] },
    (bookings) =>
      bookings?.map((item) => applyFinishedInterview(item, finished)),
  );
}

function lastFinishedBooking() {
  try {
    return localStorage.getItem(lastFinishedKey);
  } catch {
    return null;
  }
}

function applyFinishedInterview(
  booking: MemberReservation,
  finished: string | null,
): MemberReservation {
  const { room } = booking;
  return (room.status === 'IN_PROGRESS' || room.status === 'WAITING') &&
    finished === bookingIdentity(booking)
    ? { ...booking, room: { ...room, status: 'FINISHED' } }
    : booking;
}

export function applyFinishedInterviews(bookings: MemberReservation[]) {
  const finished = lastFinishedBooking();
  return finished
    ? bookings.map((item) => applyFinishedInterview(item, finished))
    : bookings;
}

export function useMemberReservations(watchLive = false) {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['reservations', email],
      enabled: !!email,
      queryFn: ({ signal }) => listReservations(signal),
      select: applyFinishedInterviews,

      refetchInterval: watchLive
        ? (query) =>
            applyFinishedInterviews(query.state.data ?? []).some((item) => {
              const state = memberBookingState(item, Date.now());
              return state.active && (state.free || state.canEnter);
            })
              ? 10_000
              : false
        : false,
    },
    queryClient,
  );
}
/** 예약 응답의 역할별 정원을 사용한다. 조회 전에는 실제 정원을 단정하지 않는다. */
export function useMemberRoomBooking(roomId: string) {
  const reservations = useMemberReservations();
  const failures = failedReads(reservations);
  const booking = failures.length
    ? undefined
    : reservations.data?.find(
        (item) =>
          item.room.id === Number(roomId) &&
          (item.status === 'RESERVED' || item.status === 'ATTENDED'),
      );
  const intervieweeSeats = booking?.room.intervieweeSeats?.total;
  const interviewerSeats = booking?.room.interviewerSeats?.total;
  const capacity =
    intervieweeSeats !== undefined && interviewerSeats !== undefined
      ? intervieweeSeats + interviewerSeats
      : undefined;
  return {
    booking,
    capacity,
    failures,
    isLoading: !failures.length && reservations.isLoading,
  };
}
export function useCurrentMemberQuery() {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['ticket-balance', email],
      enabled: !!email,
      queryFn: ({ signal }) => getMember(signal),
    },
    queryClient,
  );
}
export function useCurrentMember() {
  const member = useCurrentMemberQuery();
  return failedReads(member).length ? undefined : member.data;
}
export function useTicketBalance() {
  return useCurrentMember()?.ticketBalance;
}
export async function refreshBooking(email: string | null) {
  await Promise.all(
    [
      ['reservations', email],
      ['ticket-balance', email],
      ['rooms', email],
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
