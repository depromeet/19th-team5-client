import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  bookRoom,
  cancelReservation,
  type MemberReservation,
  reservationError,
} from '@/apis/reservationApi';
import type { Room, RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { demoRoomId } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import {
  refreshBooking,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  preparationLeadTime,
} from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';

const roles: Record<RoomRole, string> = {
  INTERVIEWEE: '면접자',
  INTERVIEWER: '면접관',
};
const statuses: Record<MemberReservation['status'], string> = {
  RESERVED: '예약됨',
  CANCELED: '취소됨',
  ATTENDED: '참여 완료',
  NO_SHOW: '미참여',
};
export function RoomBooking({ room }: { room: Room }) {
  const [role, setRole] = useState<RoomRole | null>(null);
  const email = useAuthStore((s) => s.email);
  const navigate = useNavigate();
  const now = useNow();
  const book = useMutation(
    {
      mutationFn: (role: RoomRole) => bookRoom(room.id, role),
      onSuccess: async () => {
        if (useAuthStore.getState().email !== email) return;
        await refreshBooking(email, room.id);
        navigate(reservationPaths.mine);
      },
      onError: () => {
        setRole(null);
        return refreshBooking(email, room.id);
      },
    },
    queryClient,
  );
  if (room.myReservationId !== null)
    return <Link to={reservationPaths.mine}>내 예약 보기</Link>;
  const open =
    room.status === 'OPEN' &&
    Date.parse(room.startsAt) - now > preparationLeadTime;
  return (
    <>
      {open &&
        (['INTERVIEWEE', 'INTERVIEWER'] as const).map((r) => (
          <Button
            key={r}
            disabled={book.isPending || room.seats[r].remaining <= 0}
            onClick={() => {
              book.reset();
              setRole(r);
            }}
          >
            {roles[r]}로 예약
          </Button>
        ))}
      {book.isError && (
        <p role='alert'>
          {reservationError(book.error)}{' '}
          <Link to={reservationPaths.mine}>내 예약 보기</Link>
        </p>
      )}
      <Dialog
        isOpen={role !== null}
        onCancel={() => !book.isPending && setRole(null)}
      >
        <Dialog.Header>{role && roles[role]}로 예약할까요?</Dialog.Header>
        <Dialog.Description>
          {room.title} ·{' '}
          {role === 'INTERVIEWEE'
            ? '면접권 1장을 사용해요.'
            : '면접권을 사용하지 않아요.'}
        </Dialog.Description>
        <Dialog.Footer>
          <Button disabled={book.isPending} onClick={() => setRole(null)}>
            닫기
          </Button>
          <Button
            disabled={!open || book.isPending}
            onClick={() => role && book.mutate(role)}
          >
            예약하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}

export function MemberBookings({ lobby = false }: { lobby?: boolean }) {
  const bookings = useMemberReservations();
  const email = useAuthStore((s) => s.email);
  const [selected, select] = useState<MemberReservation | null>(null);
  const now = useNow();
  const cancel = useMutation(
    {
      mutationFn: (item: MemberReservation) => cancelReservation(item.id),
      onSuccess: () => select(null),
      onSettled: (_data, _error, item) => refreshBooking(email, item.room.id),
    },
    queryClient,
  );
  if (bookings.isPending)
    return <p role='status'>예약 일정을 확인하고 있어요.</p>;
  if (bookings.isError)
    return (
      <div role='alert'>
        예약 일정을 불러오지 못했어요.{' '}
        <Button onClick={() => void bookings.refetch()}>다시 시도</Button>
      </div>
    );
  const items = lobby
    ? bookings.data
        .filter(
          (b) =>
            b.status === 'RESERVED' &&
            (String(b.room.id) === demoRoomId ||
              Date.parse(b.room.endsAt) > now),
        )
        .slice(0, 1)
    : bookings.data;
  return (
    <section className={styles.bordered}>
      <h2>{lobby ? '다음 면접' : '내 예약'}</h2>
      {!items.length && <p>예약된 면접이 없습니다</p>}
      {items.map((item) => (
        <article className={styles.info} key={item.id}>
          <h3>{item.room.title}</h3>
          <p>
            {formatRoomDate(Date.parse(item.room.startsAt))}{' '}
            {formatRoomTime(Date.parse(item.room.startsAt))} ·{' '}
            {roles[item.role]} · {statuses[item.status]}
          </p>
          {item.role === 'INTERVIEWER' &&
            item.status === 'RESERVED' &&
            canPrepareQuestions(
              'interviewer',
              Date.parse(item.room.startsAt),
              now,
            ) && (
              <Link to={`/reservations/rooms/${item.room.id}/preparation`}>
                면접 준비
              </Link>
            )}
          {!lobby &&
            item.status === 'RESERVED' &&
            Date.parse(item.cancelableUntil) > now && (
              <Button
                onClick={() => {
                  cancel.reset();
                  select(item);
                }}
              >
                예약 취소
              </Button>
            )}
          {item.status === 'RESERVED' &&
            (String(item.room.id) === demoRoomId ||
              (Date.parse(item.waitingRoomOpensAt) <= now &&
                now < Date.parse(item.room.endsAt))) && (
              <Link to={interviewPaths.waitingRoom(String(item.room.id))}>
                대기실 입장
              </Link>
            )}
        </article>
      ))}
      <Link to={lobby ? reservationPaths.mine : reservationPaths.rooms}>
        {lobby ? '내 예약 보기' : '열린 면접방 보기'}
      </Link>
      <Dialog
        isOpen={!!selected}
        onCancel={() => !cancel.isPending && select(null)}
      >
        <Dialog.Header>예약을 취소할까요?</Dialog.Header>
        <Dialog.Description>{selected?.room.title}</Dialog.Description>
        {cancel.isError && (
          <Dialog.Body role='alert'>
            {reservationError(cancel.error)}
          </Dialog.Body>
        )}
        <Dialog.Footer>
          <Button disabled={cancel.isPending} onClick={() => select(null)}>
            닫기
          </Button>
          <Button
            disabled={
              cancel.isPending ||
              !selected ||
              Date.parse(selected.cancelableUntil) <= now
            }
            onClick={() => selected && cancel.mutate(selected)}
          >
            취소하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </section>
  );
}
