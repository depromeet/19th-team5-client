import { useEffect, useMemo } from 'react';
import { offlineAuth } from '@/apis/client';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  missingInterviewers,
  preparationLeadTime,
  reservationPhase,
  upcomingBookings,
  waitingRoomLeadTime,
} from '@/utils/reservation';

export type RoomNotice = {
  id: string;
  label: string;
  reminderTime?: string;
  title: string;
  detail: string;
  action: string;
  to: string;
};

export function useReservationSchedule() {
  const rooms = useReservationStore((state) => state.rooms);
  const reservations = useReservationStore((state) => state.reservations);
  const requests = useReservationStore((state) => state.requests);
  const now = useNow();
  const refund = useReservationStore((state) => state.refundUnstaffedRooms);
  useEffect(() => {
    if (
      rooms.some(
        (room) =>
          missingInterviewers(room, now) &&
          reservations.some(
            ({ roomId, role }) => roomId === room.id && role === 'interviewee',
          ),
      )
    )
      void refund();
  }, [now, rooms, reservations, refund]);
  return useMemo(() => {
    const upcoming = upcomingBookings(rooms, reservations, now);
    const notices: RoomNotice[] = [];
    for (const { room, role } of upcoming) {
      const phase = reservationPhase(room.startsAt, now);
      const open = phase === 'open';
      const locked = phase === 'locked';
      const prepareQuestions = canPrepareQuestions(role, room.startsAt, now);
      const intervieweeReminder = locked && role === 'interviewee';
      notices.push({
        id: `${room.id}-${prepareQuestions ? 'questions' : phase}`,
        label: prepareQuestions
          ? '사전 질문 작성'
          : open
            ? '대기실 오픈'
            : locked
              ? '예약 잠금'
              : '예약 확정',
        reminderTime: intervieweeReminder
          ? formatRoomTime(room.startsAt - preparationLeadTime)
          : undefined,
        title: prepareQuestions
          ? '면접자 서류 도착!'
          : open
            ? `${room.title}, 대기실이 열렸어요.`
            : intervieweeReminder
              ? '면접까지 딱 1시간!'
              : locked
                ? '면접 시작까지 1시간 이내예요.'
                : `${room.title} 예약을 확인해요.`,
        detail: intervieweeReminder
          ? `${formatRoomTime(room.startsAt - waitingRoomLeadTime)} 대기실이 열려요. 예약 취소가 불가능해요.`
          : `${formatRoomDate(room.startsAt)} ${formatRoomTime(room.startsAt)}`,
        action: open
          ? '대기실 입장'
          : prepareQuestions
            ? '질문지 작성'
            : '예약 확인',
        to: open
          ? interviewPaths.waitingRoom(room.id)
          : prepareQuestions
            ? reservationPaths.questionSheet(room.id)
            : offlineAuth
              ? reservationPaths.room(room.id)
              : myPagePaths.schedule,
      });
    }
    if (!offlineAuth) return { now, upcoming, notices };
    for (const openedRoom of rooms) {
      if (
        !openedRoom.openedRequestId ||
        openedRoom.startsAt <= now ||
        !requests.some(
          (request) => request.id === openedRoom.openedRequestId,
        ) ||
        reservations.some((item) => item.roomId === openedRoom.id)
      )
        continue;
      notices.push({
        id: `${openedRoom.id}-opened`,
        label: '개설 요청',
        title: '요청한 면접방이 열렸어요.',
        detail: `${formatRoomDate(openedRoom.startsAt)} ${formatRoomTime(openedRoom.startsAt)} · ${openedRoom.title}`,
        action: '면접방 보기',
        to: reservationPaths.room(openedRoom.id),
      });
    }
    return { now, upcoming, notices };
  }, [rooms, reservations, requests, now]);
}
