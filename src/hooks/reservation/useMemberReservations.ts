import { useQuery } from '@tanstack/react-query';
import { getMember } from '@/apis/memberApi';
import {
  listReservations,
  type MemberReservation,
} from '@/apis/reservationApi';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  isLegacyDemo,
  isOnDemand,
  memberBookingState,
} from '@/utils/memberBooking';

// 정규방은 조기 종료 뒤에도 예정 종료 시각까지 예약 조회에 진행 중으로 표시될 수 있다.
function finishedKey({ id, room }: MemberReservation) {
  return `finished-interview:${room.id}:${id}:${room.endsAt}`;
}

export function rememberFinishedInterview(booking: MemberReservation) {
  if (isOnDemand(booking.room) || isLegacyDemo(booking.room)) return;
  try {
    sessionStorage.setItem(finishedKey(booking), '1');
  } catch {
    // 세션 저장소를 사용할 수 없으면 예약 응답을 따른다.
  }
}

function applyFinishedInterview(booking: MemberReservation): MemberReservation {
  const { room } = booking;
  if (room.status !== 'IN_PROGRESS' && room.status !== 'WAITING')
    return booking;
  try {
    return sessionStorage.getItem(finishedKey(booking))
      ? { ...booking, room: { ...room, status: 'FINISHED' } }
      : booking;
  } catch {
    return booking;
  }
}

function applyFinishedInterviews(bookings: MemberReservation[]) {
  return bookings.map(applyFinishedInterview);
}

export function useMemberReservations(
  watchLive = false,
  options?: { throwOnError: false; retry?: false },
) {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['reservations', email],
      enabled: !!email,
      queryFn: ({ signal }) => listReservations(signal),
      select: applyFinishedInterviews,
      ...options,
      refetchInterval: watchLive
        ? (query) =>
            query.state.data?.some((item) => {
              const state = memberBookingState(
                applyFinishedInterview(item),
                Date.now(),
              );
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
  // 실시간 연결과 평가 작성에는 예약 정보가 늦게 도착해도 된다.
  const reservations = useMemberReservations(false, {
    throwOnError: false,
    retry: false,
  });
  const booking = reservations.data?.find(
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
  return { booking, capacity, isLoading: reservations.isLoading };
}
export function useCurrentMemberQuery() {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['ticket-balance', email],
      enabled: !!email,
      queryFn: ({ signal }) => getMember(signal),
      retry: false,
    },
    queryClient,
  );
}
export function useCurrentMember() {
  return useCurrentMemberQuery().data;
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
