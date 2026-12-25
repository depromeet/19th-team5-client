import {
  IconChevronLeftLine,
  IconChevronRightLine,
  IconILowercaseSerifCircleLine,
} from '@karrotmarket/react-monochrome-icon';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { offlineAuth } from '@/apis/client';
import {
  cancelReservation,
  type MemberReservation,
  reservationError,
} from '@/apis/reservationApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { roleLabels } from '@/constants/interview/roleLabels';
import {
  refreshBooking,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import type { InterviewRole } from '@/types/interview/interview';
import {
  activeMemberBookings,
  isOnDemand,
  memberBookingState,
  roomTimestamp,
} from '@/utils/memberBooking';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  interviewDuration,
  isRoomConfirmed,
  minute,
  preparationLeadTime,
  recordDate,
  seoulDayStart,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import * as styles from './MyPage.css';

type ScheduleItem = {
  id: string;
  roomId: string;
  title: string;
  role: InterviewRole;
  startsAt: number;
  endsAt: number;
  opensAt: number;
  cancelUntil: number;
  status: MemberReservation['status'];
  confirmed?: boolean;
  member?: MemberReservation;
};
const labels = {
  RESERVED: '예약',
  ATTENDED: '진행 완료',
  CANCELED: '예약 취소',
  NO_SHOW: '미참여',
};
function memberItem(item: MemberReservation): ScheduleItem {
  return {
    id: String(item.id),
    roomId: String(item.room.id),
    title: item.room.title,
    role: item.role === 'INTERVIEWEE' ? 'interviewee' : 'interviewer',
    // 자유방의 달력 날짜는 대기실 공개 시각으로만 표시한다.
    startsAt:
      roomTimestamp(item.room.startsAt) ??
      roomTimestamp(item.waitingRoomOpensAt) ??
      0,
    endsAt: roomTimestamp(item.room.endsAt) ?? 0,
    opensAt: roomTimestamp(item.waitingRoomOpensAt) ?? 0,
    cancelUntil: roomTimestamp(item.cancelableUntil) ?? 0,
    status: item.room.status === 'CANCELED' ? 'CANCELED' : item.status,
    member: item,
  };
}
function canCancel(item: ScheduleItem, now: number) {
  if (item.member) return memberBookingState(item.member, now).canCancel;
  return (
    item.status === 'RESERVED' &&
    !item.confirmed &&
    now < item.cancelUntil &&
    now < item.startsAt
  );
}
function statusLabel(item: ScheduleItem, now: number) {
  if (item.member) {
    const state = memberBookingState(item.member, now);
    if (state.active) {
      if (state.inProgress) return '진행 중';
      if (state.canEnter) return '대기 중';
      return item.status === 'ATTENDED' ? '출석 완료' : '예약';
    }
    if (item.status === 'ATTENDED' && item.member.room.status === 'FINISHED')
      return '진행 완료';
  }
  if (item.status !== 'RESERVED') return labels[item.status];
  if (item.startsAt <= now) return item.endsAt > now ? '진행 중' : '종료';
  return item.confirmed ? '예약 확정' : '예약';
}
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const seoulOffset = 9 * 60 * minute;
const monthLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
});

export function SchedulePage() {
  const apiBookings = useMemberReservations(true);
  const { now } = useReservationSchedule();
  const rooms = useReservationStore((state) => state.rooms);
  const reservations = useReservationStore((state) => state.reservations);
  const cancelledIds = useReservationStore((state) => state.cancelledRoomIds);
  const cancel = useReservationStore((state) => state.cancel);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const seoul = new Date(now + seoulOffset);
  const month = new Date(
    Date.UTC(seoul.getUTCFullYear(), seoul.getUTCMonth() + monthOffset, 1),
  );
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const email = useAuthStore((s) => s.email);
  const [selectedId, select] = useState<string | null>(null);
  const items = offlineAuth
    ? rooms.flatMap<ScheduleItem>((room) => {
        const booking = reservations.find((r) => r.roomId === room.id);
        const refunded = cancelledIds.includes(room.id);
        if (!booking && !refunded) return [];
        const endsAt = room.startsAt + interviewDuration;
        return [
          {
            id: room.id,
            roomId: room.id,
            title: room.title,
            role: booking?.role ?? 'interviewee',
            startsAt: room.startsAt,
            endsAt,
            opensAt: room.startsAt - waitingRoomLeadTime,
            cancelUntil: room.startsAt - preparationLeadTime,
            confirmed: isRoomConfirmed(room),
            status: refunded
              ? 'CANCELED'
              : endsAt <= now
                ? 'ATTENDED'
                : 'RESERVED',
          },
        ];
      })
    : (apiBookings.data ?? []).map(memberItem);
  items.sort((a, b) => a.startsAt - b.startsAt);
  const upcoming = offlineAuth
    ? items.filter((item) => item.status === 'RESERVED' && item.endsAt > now)
    : activeMemberBookings(apiBookings.data ?? [], now).map(memberItem);
  const selected = items.find((item) => item.id === selectedId);
  const cancellation = useMutation(
    {
      mutationFn: async (item: ScheduleItem) => {
        if (!canCancel(item, Date.now())) throw new Error('locked');
        if (!offlineAuth) return cancelReservation(Number(item.id));
        const result = await cancel(item.roomId);
        if (result !== 'cancelled') throw new Error(result);
      },
      onSuccess: () => select(null),
      onSettled: (_data, _error, item) =>
        offlineAuth ? undefined : refreshBooking(email, Number(item.roomId)),
    },
    queryClient,
  );
  function moveMonth(offset: number) {
    setMonthOffset((current) => current + offset);
    setSelectedDay(null);
  }
  const dayItems = (date: number) =>
    items.filter((item) => seoulDayStart(item.startsAt) === date);
  const ready = offlineAuth || apiBookings.isSuccess;
  return (
    <div className={styles.split}>
      <section className={styles.schedulePanel}>
        <h1>면접 스케줄</h1>
        {!offlineAuth && apiBookings.isPending && (
          <p role='status'>예약 일정을 확인하고 있어요.</p>
        )}
        {!offlineAuth && apiBookings.isError && (
          <div role='alert'>
            예약 일정을 불러오지 못했어요.{' '}
            <Button onClick={() => void apiBookings.refetch()}>
              다시 시도
            </Button>
          </div>
        )}
        {cancellation.isSuccess && (
          <p role='status'>
            {offlineAuth && cancellation.variables.role === 'interviewee'
              ? '예약을 취소하고 면접권을 돌려드렸어요.'
              : '예약을 취소했어요.'}
          </p>
        )}
        {ready && !upcoming.length && (
          <div className={styles.stack}>
            <h2>다가오는 면접</h2>
            <div className={styles.empty}>
              <p>예약된 면접이 없습니다</p>
              <span>면접방을 예약하면 날짜와 함께 여기에 보여요.</span>
              <Link
                className={button()}
                to={offlineAuth ? reservationPaths.rooms : '/lobby/booking'}
              >
                면접방 예약
              </Link>
            </div>
          </div>
        )}
        {ready &&
          upcoming.map((item, index) => {
            const { role, startsAt, roomId } = item;
            const memberState = item.member
              ? memberBookingState(item.member, now)
              : undefined;
            const entry = memberState
              ? memberState.canEnter
              : now >= item.opensAt;
            const ongoing = memberState
              ? memberState.inProgress
              : startsAt <= now;
            const free = memberState?.free;
            const locked = !canCancel(item, now);
            const confirmed = item.confirmed && now < item.cancelUntil;
            return (
              <section key={item.id} className={styles.stack}>
                {index === 0 ? (
                  <h2 aria-label='다가오는 면접 · 다음 예약'>다가오는 면접</h2>
                ) : (
                  index === 1 && <h2>이후 예약 · {upcoming.length - 1}개</h2>
                )}
                <article className={styles.booking} data-next={index === 0}>
                  <div className={styles.row}>
                    <div>
                      <strong>
                        {free
                          ? '자유방'
                          : `${recordDate(startsAt).slice(5)} ${formatRoomTime(startsAt)}`}
                      </strong>
                      <p>
                        {roleLabels[role]} · {item.title} ·{' '}
                        {statusLabel(item, now)}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      {canCancel(item, now) && (
                        <Button
                          variant='outline'
                          size='small'
                          onClick={() => {
                            cancellation.reset();
                            select(item.id);
                          }}
                        >
                          예약 취소
                        </Button>
                      )}
                      {entry ? (
                        <Link
                          className={button({
                            variant: index === 0 ? 'tinted' : 'dark',
                            size: 'small',
                          })}
                          to={
                            offlineAuth && ongoing
                              ? interviewPaths.interviewRoom(roomId)
                              : interviewPaths.waitingRoom(roomId)
                          }
                        >
                          {memberState?.entryLabel ??
                            (ongoing ? '면접방 입장' : '대기실 입장')}
                        </Link>
                      ) : (
                        offlineAuth &&
                        canPrepareQuestions(role, startsAt, now) && (
                          <Link
                            className={button({
                              variant: index === 0 ? 'tinted' : 'dark',
                              size: 'small',
                            })}
                            to={reservationPaths.questionSheet(roomId)}
                          >
                            질문 카드 만들기
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                  <div
                    className={styles.bookingNotice}
                    data-locked={locked && !entry && !confirmed}
                    data-confirmed={confirmed && !entry}
                  >
                    <IconILowercaseSerifCircleLine size={16} aria-hidden />
                    {entry
                      ? ongoing
                        ? '면접이 진행 중이에요.'
                        : '대기실이 열렸어요.'
                      : memberState?.active && now >= item.opensAt
                        ? '입장 가능 시간이 지났어요.'
                        : locked
                          ? '예약이 확정되어 취소할 수 없어요. ' +
                            formatRoomTime(item.opensAt) +
                            '부터 입장할 수 있어요.'
                          : formatRoomTime(item.cancelUntil) +
                            ' 전까지 취소할 수 있어요.'}
                  </div>
                </article>
              </section>
            );
          })}
        {offlineAuth &&
          items
            .filter((item) => item.status === 'CANCELED')
            .map((item) => (
              <article key={item.id} className={styles.booking}>
                <div>
                  <strong>
                    {recordDate(item.startsAt).slice(5)}{' '}
                    {formatRoomTime(item.startsAt)}
                  </strong>
                  <p>{item.title} · 예약 취소</p>
                </div>
                <div className={styles.bookingNotice} data-locked>
                  <IconILowercaseSerifCircleLine size={16} aria-hidden />
                  면접관이 모이지 않아 면접이 취소됐어요. 면접권 1장을
                  돌려드렸어요.
                </div>
              </article>
            ))}
      </section>
      <aside className={styles.calendarPanel} aria-label='예약 달력'>
        <div className={styles.row}>
          <strong>{monthLabel.format(month)}</strong>
          <div className={styles.actions}>
            <Button
              size='small'
              variant='ghost'
              aria-label='이전 달'
              onClick={() => moveMonth(-1)}
            >
              <IconChevronLeftLine size={20} aria-hidden />
            </Button>
            <Button
              size='small'
              variant='ghost'
              aria-label='다음 달'
              onClick={() => moveMonth(1)}
            >
              <IconChevronRightLine size={20} aria-hidden />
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

            const events = dayItems(date);
            const status = events.some((item) =>
              item.member
                ? memberBookingState(item.member, now).active
                : item.status === 'RESERVED',
            )
              ? 'reserved'
              : events.some((item) => item.status === 'ATTENDED')
                ? 'complete'
                : undefined;
            return (
              <button
                key={date}
                type='button'
                className={styles.day}
                data-status={status}
                aria-pressed={selectedDay === date}
                aria-current={date === seoulDayStart(now) ? 'date' : undefined}
                aria-label={`${formatRoomDate(date)} ${events.map((item) => statusLabel(item, now)).join(', ')}`}
                onClick={() =>
                  setSelectedDay(date === selectedDay ? null : date)
                }
              >
                {index + 1}
              </button>
            );
          })}
        </div>
        <p className={styles.legend}>
          <span>예약</span>
          <span>진행 완료</span>
        </p>
        {ready && selectedDay !== null && (
          <div className={styles.stack} aria-live='polite'>
            {!dayItems(selectedDay).length && (
              <p className={styles.muted}>표시할 면접 일정이 없어요.</p>
            )}
            {dayItems(selectedDay).map((item) => (
              <article key={item.id} className={styles.card}>
                <strong>{formatRoomDate(item.startsAt)}</strong>
                <p>
                  {item.member && isOnDemand(item.member.room)
                    ? '자유방'
                    : formatRoomTime(item.startsAt)}{' '}
                  · {statusLabel(item, now)}
                </p>
                <p className={styles.muted}>
                  {roleLabels[item.role]} · {item.title}
                </p>
                {item.status === 'ATTENDED' &&
                  item.role === 'interviewee' &&
                  (!item.member ||
                    !memberBookingState(item.member, now).active) && (
                    <Link
                      className={button({ variant: 'outline', size: 'small' })}
                      to={myPagePaths.record(item.id)}
                    >
                      면접 기록 보기
                    </Link>
                  )}
              </article>
            ))}
          </div>
        )}
      </aside>
      <Dialog
        className={styles.confirmDialog}
        isOpen={!!selected}
        closedby='closerequest'
        onCancel={() => !cancellation.isPending && select(null)}
      >
        <Dialog.Header>
          {selected &&
            (selected.member && isOnDemand(selected.member.room)
              ? '자유방'
              : formatRoomTime(selected.startsAt))}{' '}
          면접 예약을 취소할까요?
        </Dialog.Header>
        <Dialog.Description>
          {selected && (
            <>
              {selected.member && isOnDemand(selected.member.room)
                ? '면접 시작 전까지'
                : `${formatRoomTime(selected.cancelUntil)} 전까지`}{' '}
              취소할 수 있어요.
            </>
          )}
        </Dialog.Description>
        {selected && !canCancel(selected, now) ? (
          <Dialog.Body role='alert'>
            예약 취소 가능 시간이 지났어요.
          </Dialog.Body>
        ) : (
          cancellation.isError && (
            <Dialog.Body role='alert'>
              {reservationError(cancellation.error)}
            </Dialog.Body>
          )
        )}
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            disabled={cancellation.isPending}
            onClick={() => select(null)}
          >
            닫기
          </Button>
          <Button
            variant='danger'
            size='large'
            display='block'
            disabled={
              cancellation.isPending || !selected || !canCancel(selected, now)
            }
            onClick={() => selected && cancellation.mutate(selected)}
          >
            예약 취소하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </div>
  );
}
