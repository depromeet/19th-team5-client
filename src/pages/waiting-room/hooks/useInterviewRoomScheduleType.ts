import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';

/** 면접방 종류. `REGULAR`은 정규방, `ON_DEMAND`는 운영자가 만들고 시작하는 자유방(RSV-12)이다. */
export type InterviewRoomScheduleType = 'REGULAR' | 'ON_DEMAND';

/**
 * 면접실에서 이 방이 정규방인지 자유방인지 내 예약의 `room.scheduleType`으로 알아낸다.
 * 공용 예약 타입에는 아직 이 필드가 없어 값을 직접 확인하고, 모르면 정규방으로 본다.
 */
export function useInterviewRoomScheduleType(
  roomId: string,
): InterviewRoomScheduleType {
  const booking = useMemberReservations().data?.find(
    // 마이크 체크를 마치면 출석(ATTENDED)이 되므로 취소되지 않은 예약을 모두 본다.
    (item) => item.room.id === Number(roomId) && item.status !== 'CANCELED',
  );
  const room: object | undefined = booking?.room;
  return room && 'scheduleType' in room && room.scheduleType === 'ON_DEMAND'
    ? 'ON_DEMAND'
    : 'REGULAR';
}
