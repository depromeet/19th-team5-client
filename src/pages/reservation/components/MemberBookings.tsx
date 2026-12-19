import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  bookRoom,
  type MemberReservation,
  reservationError,
} from '@/apis/reservationApi';
import type { Room, RoomRole } from '@/apis/roomApi';
import { IconIdMini } from '@/assets/icons';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { InterviewPass } from '@/components/reservation/InterviewPass';
import { myPagePaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import {
  refreshBooking,
  useTicketBalance,
} from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { formatRoomTime, preparationLeadTime } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';

export function BookingReceipt({ receipt }: { receipt: MemberReservation }) {
  const navigate = useNavigate();
  const balance = useTicketBalance();
  return (
    <Dialog
      className={styles.dialog}
      isOpen
      onCancel={() => navigate('/lobby')}
    >
      <Dialog.Header>면접 예약이 완료됐어요</Dialog.Header>
      <Dialog.Description>
        대기실 입장 시간과 내 일정을 확인해 주세요.
      </Dialog.Description>
      <Dialog.Body className={styles.stack}>
        <InterviewPass
          room={{
            title: receipt.room.title,
            startsAt: Date.parse(receipt.room.startsAt),
          }}
          role={receipt.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee'}
          opensAt={Date.parse(receipt.waitingRoomOpensAt)}
          demo={isDemoRoom(receipt.room.id)}
        />
        <dl className={styles.receiptFacts}>
          {balance !== undefined && (
            <>
              <dt>남은 면접권</dt>
              <dd>{balance}장</dd>
            </>
          )}
          <dt>취소 · 변경</dt>
          <dd>{formatRoomTime(Date.parse(receipt.cancelableUntil))} 전까지</dd>
        </dl>
      </Dialog.Body>
      <Dialog.Footer className={styles.bookingFooter}>
        <Button
          variant='secondary'
          onClick={() => navigate(myPagePaths.schedule)}
        >
          내 예약 보기
        </Button>
        <Button
          variant='dark'
          onClick={() => navigate('/lobby', { state: null })}
        >
          확인
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
export function RoomBooking({
  room,
  selectedRole,
  onBooked,
}: {
  room: Room;
  selectedRole?: RoomRole;
  onBooked?: (saved: MemberReservation) => void;
}) {
  const [role, setRole] = useState<RoomRole | null>(null);
  const email = useAuthStore((s) => s.email);
  const now = useNow();
  const [receipt, setReceipt] = useState<MemberReservation | null>(null);
  const book = useMutation(
    {
      mutationFn: (role: RoomRole) => bookRoom(room.id, role),
      onSuccess: async (saved) => {
        if (useAuthStore.getState().email !== email) return;
        setRole(null);
        (onBooked ?? setReceipt)(saved);
        await refreshBooking(email, room.id);
      },
      onError: () => {
        setRole(null);
        return refreshBooking(email, room.id);
      },
    },
    queryClient,
  );
  if (receipt) return <BookingReceipt receipt={receipt} />;
  if (room.myReservationId !== null)
    return (
      <Link
        className={button({ variant: 'secondary' })}
        to={myPagePaths.schedule}
      >
        {selectedRole ? '예약 상세보기' : '내 예약 보기'}
      </Link>
    );
  const open =
    room.status === 'OPEN' &&
    Date.parse(room.startsAt) - now > preparationLeadTime;
  return (
    <>
      {!open && selectedRole && <Button disabled>예약 마감</Button>}
      {open &&
        (selectedRole
          ? [selectedRole]
          : (['INTERVIEWEE', 'INTERVIEWER'] as const)
        ).map((r) => (
          <Button
            key={r}
            disabled={book.isPending || room.seats[r].remaining <= 0}
            onClick={() => {
              book.reset();
              setRole(r);
            }}
          >
            {selectedRole
              ? room.seats[r].remaining
                ? '예약하기'
                : '자리 마감'
              : r === 'INTERVIEWER'
                ? '면접관으로 예약'
                : '면접자로 예약'}
          </Button>
        ))}
      {getApiErrorInfo(book.error).code === 'NOT_ENOUGH_TICKETS' ? (
        <Dialog isOpen closedby='closerequest' onCancel={() => book.reset()}>
          <Dialog.Header>면접권이 부족해요</Dialog.Header>
          <Dialog.Description>
            면접관으로 참여할 때는 면접권을 사용하지 않아요.
          </Dialog.Description>
          <Dialog.Footer className={styles.bookingFooter}>
            <Button variant='secondary' onClick={() => book.reset()}>
              닫기
            </Button>
            {open && room.seats.INTERVIEWER.remaining > 0 && (
              <Button
                onClick={() => {
                  book.reset();
                  setRole('INTERVIEWER');
                }}
              >
                면접관으로 참여하기
              </Button>
            )}
          </Dialog.Footer>
        </Dialog>
      ) : getApiErrorInfo(book.error).code === 'PROFILE_INCOMPLETE' ? (
        <Dialog isOpen onCancel={() => book.reset()}>
          <Dialog.Header>면접 서류를 하나 이상 작성해 주세요</Dialog.Header>
          <Dialog.Description role='alert'>
            {reservationError(book.error)}
          </Dialog.Description>
          <Dialog.Footer className={styles.bookingFooter}>
            <Button variant='secondary' onClick={() => book.reset()}>
              닫기
            </Button>
            <Link
              className={button({ variant: 'dark' })}
              to={myPagePaths.profile}
            >
              작성하러 가기
            </Link>
          </Dialog.Footer>
        </Dialog>
      ) : (
        book.isError && (
          <p role='alert'>
            {reservationError(book.error)}{' '}
            <Link
              className={button({ variant: 'secondary' })}
              to={myPagePaths.schedule}
            >
              내 예약 보기
            </Link>
          </p>
        )
      )}
      <Dialog
        className={styles.dialog}
        isOpen={role !== null}
        onCancel={() => !book.isPending && setRole(null)}
      >
        {selectedRole && role === 'INTERVIEWEE' && (
          <IconIdMini className={styles.confirmIcon} aria-hidden />
        )}
        <Dialog.Header>
          {selectedRole
            ? role === 'INTERVIEWEE'
              ? '면접권 1장이 차감돼요'
              : '이번엔 내가 면접관이에요'
            : role === 'INTERVIEWER'
              ? '면접관으로'
              : '면접자로'}
          {!selectedRole && ' 예약할까요?'}
        </Dialog.Header>
        <Dialog.Description>
          {formatRoomTime(Date.parse(room.startsAt))} · {room.title} ·{' '}
          {role === 'INTERVIEWEE'
            ? '면접권 1장을 사용해요.'
            : '면접권을 사용하지 않아요.'}
        </Dialog.Description>
        {selectedRole && (
          <Dialog.Body className={styles.info}>
            취소 및 변경 가능 시간 · 면접 1시간 전까지
          </Dialog.Body>
        )}
        <Dialog.Footer className={styles.bookingFooter}>
          <Button
            variant='secondary'
            disabled={book.isPending}
            onClick={() => setRole(null)}
          >
            닫기
          </Button>
          <Button
            variant='dark'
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
