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
