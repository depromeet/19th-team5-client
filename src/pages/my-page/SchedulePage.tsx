import { useState } from 'react';
import { Link } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { Tag } from '@/components/common/Tag';
import { reservationPaths } from '@/constants/common/paths';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { MemberBookings } from '@/pages/reservation/components/MemberBookings';
import { ReservationEntryButton } from '@/pages/reservation/components/ReservationEntryButton';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import {
  canChangeReservationRole,
  canManageReservation,
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  interviewDuration,
  isRoomConfirmed,
  minute,
  preparationLeadTime,
  seoulDayStart,
} from '@/utils/reservation';
import * as styles from './MyPage.css';

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const seoulOffset = 9 * 60 * minute;
const monthLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
});

export function SchedulePage() {
  const apiBookings = useMemberReservations();
  const { now, upcoming } = useReservationSchedule();
  const rooms = useReservationStore((state) => state.rooms);
  const reservations = useReservationStore((state) => state.reservations);
  const cancelledIds = useReservationStore((state) => state.cancelledRoomIds);
  const cancel = useReservationStore((state) => state.cancel);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const booking = upcoming.find(({ room }) => room.id === editing);
  const seoul = new Date(now + seoulOffset);
  const month = new Date(
    Date.UTC(seoul.getUTCFullYear(), seoul.getUTCMonth() + monthOffset, 1),
  );
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const onSelectedDay = (startsAt: number) =>
    selectedDay === null || seoulDayStart(startsAt) === selectedDay;
  const cancelled = rooms.filter((room) => cancelledIds.includes(room.id));
  const ongoing = rooms.filter(
    (room) =>
      room.startsAt <= now &&
      room.startsAt + interviewDuration > now &&
      reservations.some(({ roomId }) => roomId === room.id),
  );
  const visibleOngoing = ongoing.filter(({ startsAt }) =>
    onSelectedDay(startsAt),
  );
  const visibleCancelled = cancelled.filter(({ startsAt }) =>
    onSelectedDay(startsAt),
  );
  const past = rooms.filter(
    (room) =>
      room.startsAt + interviewDuration <= now &&
      reservations.some(({ roomId }) => roomId === room.id),
  );
  const shown =
    selectedDay === null
      ? upcoming
      : upcoming.filter(
          ({ room }) => seoulDayStart(room.startsAt) === selectedDay,
        );
  const selectedPast =
    selectedDay === null
      ? []
      : past.filter(({ startsAt }) => seoulDayStart(startsAt) === selectedDay);

  function moveMonth(offset: number) {
    setMonthOffset((current) => current + offset);
    setSelectedDay(null);
  }

  function close() {
    if (pending) return;
    setEditing(null);
    setConfirming(false);
    setError('');
  }

  async function cancelBooking() {
    if (!booking || pending) return;
    setPending(true);
    setError('');
    const result = await cancel(booking.room.id);
    setPending(false);
    if (result === 'cancelled') {
      close();
      setMessage(
        booking.role === 'interviewee'
          ? '예약을 취소하고 면접권을 돌려드렸어요.'
          : '예약을 취소했어요.',
      );
    } else {
      setError(
        result === 'locked'
          ? '이 예약은 수정하거나 취소할 수 없어요.'
          : '예약을 취소하지 못했어요. 다시 시도해 주세요.',
      );
    }
  }

  return (
    <div className={styles.split}>
      <section className={styles.panel}>
        <header className={styles.stack}>
          <h1>면접 스케줄</h1>
          <p className={styles.muted}>
            예약한 면접을 확인하고, 확정 전에는 수정 · 취소할 수 있어요.
          </p>
        </header>
        <p className={styles.notice}>
          면접 1시간 전부터 예약이 잠기고, 15분 전에 대기실이 열려요.
        </p>
        {!offlineAuth ? (
          <MemberBookings day={selectedDay} />
        ) : (
          <>
            {message && <p role='status'>{message}</p>}
            <h2>
              {selectedDay === null
                ? visibleOngoing.length || visibleCancelled.length
                  ? '내 면접 일정'
                  : '다가오는 면접'
                : formatRoomDate(selectedDay)}{' '}
              ·{' '}
              {shown.length +
                selectedPast.length +
                visibleOngoing.length +
                visibleCancelled.length}
              개
            </h2>
            {shown.map(({ room, role }) => {
              const manageable = canManageReservation(room, now);
              const confirmed = isRoomConfirmed(room);
              return (
                <article key={room.id} className={styles.card}>
                  <div>
                    <Tag tone={confirmed ? 'green' : 'gray'}>
                      {confirmed
                        ? '예약 확정'
                        : manageable
                          ? '모집 중'
                          : '예약 잠금'}
                    </Tag>
                  </div>
                  <h2>
                    {formatRoomDate(room.startsAt)}{' '}
                    {formatRoomTime(room.startsAt)}
                  </h2>
                  <p className={styles.muted}>
                    {role === 'interviewee' ? '면접자' : '면접관'} ·{' '}
                    {room.title}
                  </p>
                  <p className={styles.notice}>
                    {confirmed
                      ? '정원이 차서 확정됐어요. 수정 · 취소할 수 없어요.'
                      : manageable
                        ? `${formatRoomTime(room.startsAt - preparationLeadTime)}까지 수정 · 취소할 수 있어요.`
                        : '면접 시작 1시간 전부터 수정 · 취소할 수 없어요.'}
                  </p>
                  <div className={styles.actions}>
                    {manageable && (
                      <Button
                        variant='outline'
                        onClick={() => {
                          setMessage('');
                          setEditing(room.id);
                        }}
                      >
                        예약 수정 · 취소
                      </Button>
                    )}
                    {canPrepareQuestions(role, room.startsAt, now) && (
                      <Link
                        className={button()}
                        to={reservationPaths.questionSheet(room.id)}
                      >
                        질문 카드 만들기
                      </Link>
                    )}
                    <ReservationEntryButton room={room} now={now} />
                  </div>
                </article>
              );
            })}
            {visibleOngoing.map((room) => (
              <article key={room.id} className={styles.card}>
                <strong>{room.title} · 진행 중</strong>
                <p>
                  {formatRoomDate(room.startsAt)}{' '}
                  {formatRoomTime(room.startsAt)}
                </p>
                <ReservationEntryButton room={room} now={now} />
              </article>
            ))}
            {visibleCancelled.map((room) => (
              <article key={room.id} className={styles.card}>
                <strong>{room.title} · 예약 취소</strong>
                <p>
                  {formatRoomDate(room.startsAt)}{' '}
                  {formatRoomTime(room.startsAt)}
                </p>
                <p>
                  면접관이 모이지 않아 면접이 취소됐어요. 면접권 1장을
                  돌려드렸어요.
                </p>
              </article>
            ))}
            {selectedPast.map((room) => (
              <article className={styles.card} key={room.id}>
                <strong>{room.title}</strong>
                <p>{formatRoomTime(room.startsAt)} · 진행 완료</p>
              </article>
            ))}
            {!shown.length &&
              !selectedPast.length &&
              !visibleOngoing.length &&
              !visibleCancelled.length && (
                <p className={styles.notice}>표시할 면접 일정이 없어요.</p>
              )}
            {!upcoming.length && (
              <div>
                <Link className={button()} to={reservationPaths.rooms}>
                  면접방 예약
                </Link>
              </div>
            )}
          </>
        )}
      </section>
      <aside className={styles.aside} aria-label='예약 달력'>
        <div className={styles.row}>
          <strong>{monthLabel.format(month)}</strong>
          <div className={styles.actions}>
            <Button
              size='small'
              variant='ghost'
              aria-label='이전 달'
              onClick={() => moveMonth(-1)}
            >
              ‹
            </Button>
            <Button
              size='small'
              variant='ghost'
              aria-label='다음 달'
              onClick={() => moveMonth(1)}
            >
              ›
            </Button>
          </div>
        </div>
        <div className={styles.calendar}>
          {weekdays.map((day) => (
            <span className={styles.muted} key={day}>
              {day}
            </span>
          ))}
          {weekdays.slice(0, month.getUTCDay()).map((day) => (
            <span key={`offset-${day}`} />
          ))}
          {Array.from({ length: days }, (_, index) => {
            const date = Date.UTC(year, monthIndex, index + 1) - seoulOffset;
            const hasBooking = upcoming.some(
              ({ room }) => seoulDayStart(room.startsAt) === date,
            );
            const hasPast = past.some(
              ({ startsAt }) => seoulDayStart(startsAt) === date,
            );
            const active = ongoing.some(
              ({ startsAt }) => seoulDayStart(startsAt) === date,
            );
            const refunded = cancelled.some(
              ({ startsAt }) => seoulDayStart(startsAt) === date,
            );
            const offlineStatus =
              active || hasBooking
                ? 'reserved'
                : hasPast || refunded
                  ? 'complete'
                  : undefined;
            const apiDay = apiBookings.data?.filter(
              (b) => seoulDayStart(Date.parse(b.room.startsAt)) === date,
            );
            const status = offlineAuth
              ? offlineStatus
              : apiDay?.some((b) => b.status === 'RESERVED')
                ? 'reserved'
                : apiDay?.length
                  ? 'complete'
                  : undefined;
            const dayLabel = offlineAuth
              ? active
                ? ' 진행 중'
                : refunded
                  ? ' 예약 취소'
                  : hasBooking
                    ? ' 예약'
                    : hasPast
                      ? ' 진행 완료'
                      : ''
              : apiDay
                  ?.map(
                    (b) =>
                      ({
                        RESERVED: '예약',
                        CANCELED: '예약 취소',
                        ATTENDED: '참여 완료',
                        NO_SHOW: '미참여',
                      })[b.status],
                  )
                  .join(', ');
            return (
              <button
                type='button'
                className={styles.day}
                key={date}
                data-status={status}
                aria-pressed={selectedDay === date}
                aria-label={`${formatRoomDate(date)} ${dayLabel ?? ''}`}
                onClick={() =>
                  setSelectedDay(selectedDay === date ? null : date)
                }
              >
                {index + 1}
              </button>
            );
          })}
        </div>
        <p className={styles.muted}>● 예약　● 진행 완료</p>
      </aside>
      <Dialog
        closedby='closerequest'
        isOpen={Boolean(booking)}
        onCancel={close}
      >
        <Dialog.Header>
          {confirming ? '예약을 취소할까요?' : '예약 수정 · 취소'}
        </Dialog.Header>
        <Dialog.Description>
          {confirming && booking?.role === 'interviewee'
            ? '예약에 사용한 면접권 1장을 돌려드려요.'
            : booking?.room.title}
        </Dialog.Description>
        {error && <Dialog.Body role='alert'>{error}</Dialog.Body>}
        <Dialog.Footer>
          <Button variant='outline' disabled={pending} onClick={close}>
            닫기
          </Button>
          {booking &&
            canChangeReservationRole(booking.room, booking.role, now) &&
            !confirming && (
              <Link
                className={button({ variant: 'secondary' })}
                to={`${reservationPaths.room(booking.room.id)}?changeRole=1`}
              >
                역할 변경
              </Link>
            )}
          {booking && canManageReservation(booking.room, now) && (
            <Button
              variant='danger'
              disabled={pending}
              onClick={confirming ? cancelBooking : () => setConfirming(true)}
            >
              {confirming ? '예약 취소하기' : '예약 취소'}
            </Button>
          )}
        </Dialog.Footer>
      </Dialog>
    </div>
  );
}
