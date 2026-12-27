import { apiClient } from './client';

export type RoomRole = 'INTERVIEWEE' | 'INTERVIEWER';
export type Room = {
  id: number;
  title: string;
  scheduleType?: 'REGULAR' | 'ON_DEMAND';
  startsAt: string | null;
  endsAt: string | null;
  status:
    | 'OPEN'
    | 'LOCKED'
    | 'WAITING'
    | 'IN_PROGRESS'
    | 'FINISHED'
    | 'CANCELED';
  seats: Record<RoomRole, { total: number; remaining: number }>;
  myReservationId: number | null;
};

export async function listRooms(
  role: RoomRole,
  date: string,
  signal: AbortSignal,
) {
  const { data } = await apiClient.get<{ items: Room[] }>(
    '/api/v1/interview-rooms',
    { params: { role, date }, signal },
  );
  return data.items;
}

export async function getRoom(id: string, signal: AbortSignal) {
  return (
    await apiClient.get<Room>(
      `/api/v1/interview-rooms/${encodeURIComponent(id)}`,
      { signal },
    )
  ).data;
}

export type RoomRequestQuota = {
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
};
export async function getRequestQuota(signal: AbortSignal) {
  return (
    await apiClient.get<RoomRequestQuota>('/api/v1/room-requests/quota', {
      signal,
    })
  ).data;
}

export async function submitRoomRequest(input: {
  title: string;
  startsAt: string;
  reason: string;
}) {
  return (
    await apiClient.post<{ quota: RoomRequestQuota }>(
      '/api/v1/room-requests',
      input,
    )
  ).data;
}
