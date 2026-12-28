import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  bookRoom,
  listReservations,
  type MemberReservation,
  reservationError,
} from '@/apis/reservationApi';
import type { Room, RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { myPagePaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import {
  refreshBooking,
  useTicketBalance,
} from '@/hooks/reservation/useMemberReservations';
import { useActionMutation } from '@/queries/useActionMutation';
import { useAuthStore } from '@/stores/authStore';
import {
  canBookMemberRoom,
  isOnDemand,
  roomTimestamp,
} from '@/utils/memberBooking';
import { formatRoomTime } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';
import {
  BookingConfirmation,
  BookingTicket,
  TicketImage,
} from './BookingTicket';
import * as ticket from './BookingTicket.css';

export function BookingReceipt({ receipt }: { receipt: MemberReservation }) {
  const navigate = useNavigate();
  const balance = useTicketBalance();
  return (
    <Dialog
      className={ticket.dialog}
      isOpen
      onCancel={() => navigate('/lobby')}
    >
      <Dialog.Header>면접 예약이 완료됐어요</Dialog.Header>
      <Dialog.Description className={ticket.warning}>
        {isOnDemand(receipt.room)
          ? '면접 종료 전까지 입장할 수 있어요.'
          : '10분 넘게 늦으면 노쇼 경고 1회, 2회 쌓이면 이용이 제한돼요.'}
      </Dialog.Description>
      <Dialog.Body className={styles.stack}>
        <BookingTicket receipt={receipt} />
        <dl className={ticket.facts}>
          {balance !== undefined && (
            <>
              <dt>남은 면접권</dt>
              <dd data-balance>{balance}장</dd>
            </>
          )}
          <dt>취소</dt>
          <dd>
            {isOnDemand(receipt.room)
              ? '면접 시작 전까지'
              : `${formatRoomTime(roomTimestamp(receipt.cancelableUntil) ?? 0)} 전까지`}
          </dd>
        </dl>
      </Dialog.Body>
      <Dialog.Footer className={ticket.actions}>
        <Button
          size='large'
          variant='secondary'
          onClick={() => navigate(myPagePaths.schedule)}
        >
          내 예약 보기
        </Button>
        <Button
          size='large'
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
  selectedRole: RoomRole;
  onBooked: (saved: MemberReservation) => void;
}) {
  const [role, setRole] = useState<RoomRole | null>(null);
  const email = useAuthStore((s) => s.email);
  const now = useNow();
  const book = useActionMutation('예약을 완료하지 못했어요', {
    description: reservationError,
    handled: (error) =>
      ['NOT_ENOUGH_TICKETS', 'PROFILE_INCOMPLETE'].includes(
        getApiErrorInfo(error).code ?? '',
      ),
    retryInput: (input) => ({ ...input, verify: true }),
    mutationFn: async ({
      role,
      verify,
    }: {
      role: RoomRole;
      verify?: boolean;
    }) => {
      if (verify) {
        const reservations = await listReservations();
        const saved = reservations.find(
          (r) =>
            (r.status === 'RESERVED' || r.status === 'ATTENDED') &&
            r.room.id === room.id,
        );
        if (saved) return saved;
        if (
          useAuthStore.getState().email !== email ||
          !canBookMemberRoom(room, Date.now())
        )
          throw new Error('Reservation unavailable');
      }
      return bookRoom(room.id, role);
    },
    onSuccess: async (saved) => {
      if (useAuthStore.getState().email !== email) return;
      setRole(null);
      await refreshBooking(email);
      if (useAuthStore.getState().email === email) onBooked(saved);
    },
    onError: () => {
      setRole(null);
      return refreshBooking(email);
    },
  });
  if (room.myReservationId !== null)
    return (
      <Link
        className={button({ variant: 'secondary' })}
        to={myPagePaths.schedule}
      >
        내 예약 보기
      </Link>
    );
  const open = canBookMemberRoom(room, now);
  const free = isOnDemand(room);
  return (
    <>
      {open ? (
        <Button
          disabled={book.isPending || room.seats[selectedRole].remaining <= 0}
          onClick={() => {
            book.reset();
            setRole(selectedRole);
          }}
        >
          예약하기
        </Button>
      ) : (
        <Button disabled>예약 마감</Button>
      )}
      {getApiErrorInfo(book.error).code === 'NOT_ENOUGH_TICKETS' ? (
        <Dialog
          className={ticket.dialog}
          isOpen
          closedby='closerequest'
          onCancel={() => book.reset()}
        >
          <TicketImage shortage />
          <Dialog.Header>면접권이 다 떨어졌어요</Dialog.Header>
          <Dialog.Description>
            {room.seats.INTERVIEWER.remaining > 0 &&
              `이 방에 면접관 자리가 ${room.seats.INTERVIEWER.remaining}개 남았어요. `}
            면접관으로 참여할 때는 면접권을 사용하지 않아요.
          </Dialog.Description>
          <Dialog.Footer className={ticket.actions}>
            <Button
              size='large'
              variant='secondary'
              onClick={() => book.reset()}
            >
              닫기
            </Button>
            {open && room.seats.INTERVIEWER.remaining > 0 && (
              <Button
                size='large'
                variant='dark'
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
      ) : null}
      <Dialog
        className={ticket.dialog}
        isOpen={role !== null}
        onCancel={() => !book.isPending && setRole(null)}
      >
        {role && (
          <BookingConfirmation
            role={role}
            startsAt={room.startsAt}
            free={free}
          />
        )}
        <Dialog.Footer className={ticket.actions}>
          <Button
            size='large'
            variant='secondary'
            disabled={book.isPending}
            onClick={() => setRole(null)}
          >
            취소
          </Button>
          <Button
            size='large'
            variant='dark'
            disabled={!open || book.isPending}
            onClick={() => role && book.mutate({ role })}
          >
            예약하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
