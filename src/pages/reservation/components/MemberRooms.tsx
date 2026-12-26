import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { getRoom, listRooms, type Room, type RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Glyph } from '@/components/common/Glyph';
import { Radio } from '@/components/common/Radio';
import { TextField } from '@/components/common/TextField';
import { reservationPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import {
  canBookMemberRoom,
  isOnDemand,
  roomTimestamp,
} from '@/utils/memberBooking';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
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
const statusLabels = {
  OPEN: '예약 가능',
  LOCKED: '예약 마감',
  WAITING: '대기 중',
  IN_PROGRESS: '진행 중',
  FINISHED: '종료',
  CANCELED: '취소',
};

export function RoomSummary({ room }: { room: Room }) {
  const start = roomTimestamp(room.startsAt);
  return (
    <>
      <time dateTime={room.startsAt ?? undefined}>
        {isOnDemand(room)
          ? '99:99 (자유방)'
          : start !== undefined
            ? `${formatRoomDate(start)} ${formatRoomTime(start)}`
            : '–'}
      </time>
      <h2 className={card.title}>{room.title}</h2>
      <p>
        {statusLabels[room.status]}
        {room.myReservationId !== null && ' · 예약됨'}
      </p>
      <p>
        {roles.INTERVIEWEE} {room.seats.INTERVIEWEE.remaining}자리 ·{' '}
        {roles.INTERVIEWER} {room.seats.INTERVIEWER.remaining}자리 남음
      </p>
    </>
  );
}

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
  selectedRole,
}: {
  selectedRole?: RoomRole;
} = {}) {
  const [receipt, setReceipt] = useState<MemberReservation | null>(null);
  const [filterRole, setRole] = useState<RoomRole>('INTERVIEWEE');
  const role = selectedRole ?? filterRole;
  const now = useNow(!!selectedRole);
  const [chosenDate, setDate] = useState(() => dates.format(new Date()));
  const date = selectedRole ? dates.format(now) : chosenDate;
  const email = useAuthStore((s) => s.email);
  const rooms = useQuery(
    {
      queryKey: ['rooms', email, role, date],
      enabled: !!email && !!date,
      queryFn: ({ signal }) => listRooms(role, date, signal),
    },
    queryClient,
  );
  if (selectedRole) {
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
        {receipt && <BookingReceipt receipt={receipt} />}
        {rooms.isPending ? (
          <p role='status'>면접방을 불러오는 중이에요.</p>
        ) : rooms.isError ? (
          <div role='alert'>
            면접방을 불러오지 못했어요.{' '}
            <Button onClick={() => void rooms.refetch()}>다시 시도</Button>
          </div>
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
                          <strong>{total - remaining}</strong> / {total}
                        </span>
                      </td>
                      <td>
                        <RoomBooking
                          room={room}
                          selectedRole={role}
                          onBooked={setReceipt}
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
  return (
    <>
      <div className={styles.row}>
        <fieldset className={styles.chips}>
          <legend>참여 역할</legend>
          <Radio
            name='role'
            checked={role === 'INTERVIEWEE'}
            onChange={() => setRole('INTERVIEWEE')}
          >
            면접자
          </Radio>
          <Radio
            name='role'
            checked={role === 'INTERVIEWER'}
            onChange={() => setRole('INTERVIEWER')}
          >
            면접관
          </Radio>
        </fieldset>
        <TextField
          label='면접 날짜 (한국 시간)'
          type='date'
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      {!date ? (
        <p>날짜를 선택해 주세요.</p>
      ) : rooms.isPending ? (
        <p role='status'>면접방을 불러오는 중이에요.</p>
      ) : rooms.isError ? (
        <div role='alert'>
          면접방을 불러오지 못했어요.{' '}
          <Button onClick={() => void rooms.refetch()}>다시 시도</Button>
        </div>
      ) : rooms.data?.length ? (
        <div className={styles.grid}>
          {rooms.data.map((room) => (
            <article key={room.id} className={card.card}>
              <RoomSummary room={room} />
              <Link to={reservationPaths.room(String(room.id))}>
                방 살펴보기
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p>이 조건에 맞는 면접방이 없어요.</p>
      )}
    </>
  );
}

export function MemberRoomDetail() {
  const { roomId = '' } = useParams();
  const email = useAuthStore((s) => s.email);
  const valid = /^[1-9]\d*$/.test(roomId);
  const room = useQuery(
    {
      queryKey: ['room', email, roomId],
      enabled: !!email && valid,
      queryFn: ({ signal }) => getRoom(roomId, signal),
      retry: false,
    },
    queryClient,
  );
  if (valid && room.isPending)
    return <p role='status'>면접방을 불러오는 중이에요.</p>;
  const unavailable =
    !valid ||
    (axios.isAxiosError(room.error) && room.error.response?.status === 404);
  return (
    <>
      {unavailable ? (
        <h1>조회할 수 없는 면접방이에요</h1>
      ) : room.isError ? (
        <div role='alert'>
          면접방을 불러오지 못했어요.{' '}
          <Button onClick={() => void room.refetch()}>다시 시도</Button>
        </div>
      ) : (
        room.data && (
          <article className={card.card}>
            <RoomSummary room={room.data} />
            <RoomBooking room={room.data} />
          </article>
        )
      )}
      <Link to={reservationPaths.rooms}>열린 면접방 보기</Link>
    </>
  );
}
