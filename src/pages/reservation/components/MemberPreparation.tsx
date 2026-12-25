import { Link, useParams } from 'react-router';
import { Button } from '@/components/common/Button';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { memberWaitingRoomDuration } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';

/** 예전 사전 질문 URL로 접근해도 대기실에서만 작성할 수 있다. */
export function MemberPreparation() {
  const roomId = Number(useParams().roomId);
  const reservations = useMemberReservations();
  const now = useNow();
  const booking = reservations.data?.find(
    (item) =>
      item.room.id === roomId &&
      item.room.status !== 'CANCELED' &&
      (item.status === 'RESERVED' || item.status === 'ATTENDED') &&
      item.role === 'INTERVIEWER',
  );
  const entry =
    booking &&
    (isDemoRoom(roomId) ||
      (now >= Date.parse(booking.waitingRoomOpensAt) &&
        now < Date.parse(booking.room.startsAt) + memberWaitingRoomDuration));
  return (
    <section className={styles.form}>
      <h1>면접 준비</h1>
      <Link to={reservationPaths.mine}>내 예약</Link>
      {reservations.isError ? (
        <div role='alert'>
          예약 일정을 불러오지 못했어요.{' '}
          <Button onClick={() => void reservations.refetch()}>다시 조회</Button>
        </div>
      ) : (
        <p>
          {!Number.isSafeInteger(roomId) || roomId < 1
            ? '면접방 주소를 확인해 주세요.'
            : reservations.isLoading
              ? '예약 일정을 확인하고 있어요.'
              : booking
                ? '사전 질문은 대기실 입장 후 작성할 수 있어요.'
                : '이 면접의 면접관 예약이 없어요.'}
        </p>
      )}
      {entry && (
        <Link to={interviewPaths.waitingRoom(String(roomId))}>대기실 입장</Link>
      )}
    </section>
  );
}
