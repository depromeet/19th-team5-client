import { Link, useParams } from 'react-router';
import { ReadError } from '@/components/common/ReadError';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { failedReads } from '@/queries/queryClient';
import { memberBookingState } from '@/utils/memberBooking';
import * as styles from '../ReservationLayout.css';

/** 예전 사전 질문 URL로 접근해도 대기실에서만 작성할 수 있다. */
export function MemberPreparation() {
  const roomId = Number(useParams().roomId);
  const reservations = useMemberReservations();
  const now = useNow();
  const failures = failedReads(reservations);
  if (failures.length) return <ReadError queries={failures} />;
  const booking = reservations.data?.find(
    (item) =>
      item.room.id === roomId &&
      item.room.status !== 'CANCELED' &&
      (item.status === 'RESERVED' || item.status === 'ATTENDED') &&
      item.role === 'INTERVIEWER',
  );
  const state = booking ? memberBookingState(booking, now) : undefined;
  const entry = state?.canPrepare && state.canEnter;
  return (
    <section className={styles.form}>
      <h1>면접 준비</h1>
      <Link to={myPagePaths.schedule}>내 예약</Link>
      <p>
        {!Number.isSafeInteger(roomId) || roomId < 1
          ? '면접방 주소를 확인해 주세요.'
          : reservations.isLoading
            ? '예약 일정을 확인하고 있어요.'
            : booking
              ? '사전 질문은 대기실 입장 후 작성할 수 있어요.'
              : '이 면접의 면접관 예약이 없어요.'}
      </p>
      {entry && (
        <Link to={interviewPaths.waitingRoom(String(roomId))}>
          {state.entryLabel}
        </Link>
      )}
    </section>
  );
}
