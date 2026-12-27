import { useQuery } from '@tanstack/react-query';
import { offlineAuth } from '@/apis/client';
import { getMember } from '@/apis/memberApi';
import { listReservations } from '@/apis/reservationApi';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useMemberReservations() {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['reservations', email],
      enabled: !!email && !offlineAuth,
      queryFn: ({ signal }) => listReservations(signal),
      retry: false,
    },
    queryClient,
  );
}
export function useCurrentMemberQuery() {
  const email = useAuthStore((s) => s.email);
  return useQuery(
    {
      queryKey: ['ticket-balance', email],
      enabled: !!email && !offlineAuth,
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
