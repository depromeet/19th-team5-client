import { useQuery } from '@tanstack/react-query';
import { offlineAuth } from '@/apis/client';
import { getMember } from '@/apis/memberApi';
import { listReservations } from '@/apis/reservationApi';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { memberBookingState } from '@/utils/memberBooking';

export function useMemberReservations(watchLive = false) {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['reservations', email],
      enabled: !!email && !offlineAuth,
      queryFn: ({ signal }) => listReservations(signal),
      retry: false,
      refetchInterval: watchLive
        ? (query) =>
            query.state.data?.some((item) => {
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
  const booking = useMemberReservations().data?.find(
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
  return { booking, capacity };
}
export function useCurrentMember() {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['ticket-balance', email],
      enabled: !!email && !offlineAuth,
      queryFn: ({ signal }) => getMember(signal),

      retry: false,
    },
    queryClient,
  ).data;
}
export function useTicketBalance() {
  return useCurrentMember()?.ticketBalance;
}
export async function refreshBooking(email: string | null, roomId: number) {
  await Promise.all(
    [
      ['reservations', email],
      ['ticket-balance', email],
      ['room', email, String(roomId)],
      ['rooms', email],
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
