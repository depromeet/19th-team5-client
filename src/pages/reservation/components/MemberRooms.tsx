import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  type MemberReservation,
  reservationError,
} from '@/apis/reservationApi';
import { listRooms, type RoomRole } from '@/apis/roomApi';
import { button } from '@/components/common/Button.css';
import { ErrorToast } from '@/components/common/ErrorToast';
import { Glyph } from '@/components/common/Glyph';
import { ReadError } from '@/components/common/ReadError';
import { myPagePaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import {
  canBookMemberRoom,
  isOnDemand,
  roomTimestamp,
} from '@/utils/memberBooking';
import { formatRoomTime } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';
import { BookingReceipt, RoomBooking } from './MemberBookings';
import * as card from './RoomCard.css';

const roles = { INTERVIEWEE: '면접자', INTERVIEWER: '면접관' } as const;
const dates = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function watchRoomScroll(container: HTMLDivElement | null) {
  if (!container) return;
  const update = () => {
    const remaining =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    container.toggleAttribute('data-more', remaining > 1);
  };
  const observer = new ResizeObserver(update);
  observer.observe(container);
  const table = container.querySelector('table');
  if (table) observer.observe(table);
  container.addEventListener('scroll', update);
  return () => {
    observer.disconnect();
    container.removeEventListener('scroll', update);
  };
}

export function MemberRoomList({
  selectedRole: role,
}: {
  selectedRole: RoomRole;
}) {
  const [bookingError, setBookingError] = useState<Error>();
  const [receipt, setReceipt] = useState<MemberReservation | null>(null);
  const now = useNow();
  const date = dates.format(now);
  const email = useAuthStore((s) => s.email);
  const rooms = useQuery(
    {
      queryKey: ['rooms', email, role, date],
      enabled: !!email,
      queryFn: ({ signal }) => listRooms(role, date, signal),
    },
    queryClient,
  );
  const failures = failedReads(rooms);
  const filtered = rooms.data
    ?.filter((room) => canBookMemberRoom(room, now))
    .sort(
      (a, b) =>
        Number(isOnDemand(b)) - Number(isOnDemand(a)) ||
        (roomTimestamp(a.startsAt) ?? 0) - (roomTimestamp(b.startsAt) ?? 0) ||
        a.id - b.id,
    );
  return (
    <section className={styles.stack}>
      {bookingError && (
        <ErrorToast>
          {reservationError(bookingError)}
          {getApiErrorInfo(bookingError).code === 'PROFILE_INCOMPLETE' ? (
            <Link
              className={button({ variant: 'secondary' })}
              to={myPagePaths.profile}
            >
              작성하러 가기
            </Link>
          ) : (
            <Link
              className={button({ variant: 'secondary' })}
              to={myPagePaths.schedule}
            >
              내 예약 보기
            </Link>
          )}
        </ErrorToast>
      )}
      {receipt && <BookingReceipt receipt={receipt} />}
      {failures.length ? (
        <ReadError queries={failures} title='면접방을 불러오지 못했어요.' />
      ) : rooms.isPending ? (
        <p role='status'>면접방을 불러오는 중이에요.</p>
      ) : (
        <div ref={watchRoomScroll} className={card.lobbyGrid}>
          <table className={card.rooms} aria-label={`${roles[role]} 면접방`}>
            <thead>
              <tr>
                <th scope='col'>시작 시간</th>
                <th scope='col'>면접방 이름</th>
                <th scope='col'>남은 자리</th>
                <th scope='col'>예약</th>
              </tr>
            </thead>
            <tbody>
              {filtered?.length === 0 && (
                <tr>
                  <td colSpan={4} className={card.lobbyEmpty}>
                    <h3>오늘 열린 면접방이 없어요</h3>
                  </td>
                </tr>
              )}
              {filtered?.map((room) => {
                const { remaining, total } = room.seats[role];
                const letter = room.title.match(/[A-Z](?=룸)/);
                return (
                  <tr key={room.id}>
                    <td>
                      <time dateTime={room.startsAt ?? undefined}>
                        {isOnDemand(room)
                          ? '99:99'
                          : formatRoomTime(roomTimestamp(room.startsAt) ?? 0)}
                      </time>
                    </td>
                    <th scope='row'>
                      {letter?.index !== undefined ? (
                        <>
                          {room.title.slice(0, letter.index)}
                          <span className={card.accent}>{letter[0]}</span>
                          {room.title.slice(letter.index + 1)}
                        </>
                      ) : (
                        room.title
                      )}
                    </th>
                    <td>
                      <span className={visuallyHidden}>
                        {total}자리 중 {remaining}자리 남음
                      </span>
                      <span className={card.seatGroup} aria-hidden='true'>
                        {Array.from(
                          { length: total },
                          (_, index) => index + 1,
                        ).map((seat) => (
                          <Glyph
                            key={seat}
                            name='chair'
                            width={16}
                            height={16}
                            className={
                              seat > total - remaining
                                ? card.availableSeat
                                : undefined
                            }
                          />
                        ))}
                        <strong>{remaining}</strong> / {total}
                      </span>
                    </td>
                    <td>
                      <RoomBooking
                        room={room}
                        selectedRole={role}
                        onBooked={setReceipt}
                        onFailure={setBookingError}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
