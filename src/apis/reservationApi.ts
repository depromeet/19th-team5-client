import axios from 'axios';
import { apiClient } from './client';
import type { Room, RoomRole } from './roomApi';

export type MemberReservation = {
  id: number;
  status: 'RESERVED' | 'CANCELED' | 'ATTENDED' | 'NO_SHOW';
  cancelReason?: 'MEMBER' | 'ROOM_CANCELED' | null;
  role: RoomRole;
  room: Pick<
    Room,
    'id' | 'title' | 'status' | 'scheduleType' | 'startsAt' | 'endsAt'
  > & {
    intervieweeSeats: Room['seats']['INTERVIEWEE'];
    interviewerSeats: Room['seats']['INTERVIEWER'];
  };
  cancelableUntil: string | null;
  waitingRoomOpensAt: string;
};

const path = '/api/v1/reservations';
export async function listReservations(signal?: AbortSignal) {
  return (await apiClient.get<{ items: MemberReservation[] }>(path, { signal }))
    .data.items;
}
export async function bookRoom(roomId: number, role: RoomRole) {
  return (await apiClient.post<MemberReservation>(path, { roomId, role })).data;
}
export async function cancelReservation(id: number) {
  await apiClient.delete(`${path}/${id}`);
}
const messages: Record<string, string> = {
  ROOM_FULL: '선택한 역할의 자리가 마감됐어요.',
  ALREADY_RESERVED:
    '같은 시간에 예약한 면접이 있어요. 내 예약을 확인해 주세요.',
  NOT_ENOUGH_TICKETS: '면접권이 부족해요. 남은 면접관 자리를 확인해 주세요.',
  RESERVATION_LOCKED: '지금은 이 방을 예약하거나 취소할 수 없어요.',
  PROFILE_INCOMPLETE:
    '마이페이지에 경험, 자기소개서, 포트폴리오 중 하나를 등록해 주세요.',
  MEMBER_RESTRICTED: '현재 면접 예약이 제한된 계정이에요.',
  NOT_ONBOARDED: '온보딩을 먼저 완료해 주세요.',
  NOT_FOUND: '조회할 수 없는 방 또는 예약이에요.',
};
export function reservationError(error: unknown) {
  return (
    (axios.isAxiosError(error) && messages[error.response?.data?.code]) ||
    '예약 처리 여부를 확인하지 못했어요. 다시 요청하면 예약 내역을 먼저 확인해요.'
  );
}
