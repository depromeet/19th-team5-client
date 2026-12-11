import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { getRoom, listRooms, type Room, type RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Radio } from '@/components/common/Radio';
import { TextField } from '@/components/common/TextField';
import { reservationPaths } from '@/constants/common/paths';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  formatRoomDate,
  formatRoomTime,
  requestHours,
} from '@/utils/reservation';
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
  const start = Date.parse(room.startsAt);
  return (
    <>
      <time dateTime={room.startsAt}>
        {formatRoomDate(start)} {formatRoomTime(start)}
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

export function MemberRoomList({
  selectedRole,
  onRequest,
}: {
  selectedRole?: RoomRole;
  onRequest?: (date: string, hour: string) => void;
} = {}) {
  const [receipt, setReceipt] = useState<MemberReservation | null>(null);
  const [filterRole, setRole] = useState<RoomRole>('INTERVIEWEE');
  const role = selectedRole ?? filterRole;
  const [date, setDate] = useState(() => dates.format(new Date()));
  const [hour, setHour] = useState('');
  const email = useAuthStore((s) => s.email);
  const rooms = useQuery(
    {
      queryKey: ['rooms', email, role, date],
      enabled: !!email && !!date,
      queryFn: ({ signal }) => listRooms(role, date, signal),
    },
    queryClient,
  );
  const hours = [
    ...new Set([
      ...requestHours.map((h) => `${h}:00`),
      ...(rooms.data ?? []).map((room) =>
        formatRoomTime(Date.parse(room.startsAt)),
      ),
    ]),
  ].sort();
  const filtered = rooms.data?.filter(
    (room) => !hour || formatRoomTime(Date.parse(room.startsAt)) === hour,
  );
  if (selectedRole && onRequest) {
    const request = () => onRequest(date, hour);
    return (
      <section className={styles.stack}>
        {receipt && <BookingReceipt receipt={receipt} />}
        <div className={styles.row}>
          <fieldset className={styles.chips} aria-label='시간대'>
            {['', ...hours].map((time) => (
              <button
                type='button'
                key={time}
                className={card.filter}
                aria-pressed={hour === time}
                onClick={() => setHour(time)}
              >
                {time || '전체'}
              </button>
            ))}
          </fieldset>
          <div className={styles.chips}>
            <input
              aria-label='면접 날짜 (한국 시간)'
              className={card.dateFilter}
              type='date'
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            {!!filtered?.length && (
              <Button variant='dark' size='small' onClick={request}>
                면접방 개설 요청하기
              </Button>
            )}
          </div>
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
        ) : filtered?.length ? (
          <div className={card.lobbyGrid}>
            {filtered.map((room) => (
              <article className={card.lobbyRoom} key={room.id}>
                <time className={card.time} dateTime={room.startsAt}>
                  {formatRoomTime(Date.parse(room.startsAt))}
                </time>
                <div className={styles.row}>
                  <h3 className={card.title}>{room.title}</h3>
                  <small>
                    남은 자리　{room.seats[role].remaining} /{' '}
                    {room.seats[role].total}
                  </small>
                </div>
                <RoomBooking
                  room={room}
                  selectedRole={role}
                  onBooked={setReceipt}
                />
              </article>
            ))}
          </div>
        ) : (
          <div className={card.lobbyEmpty}>
            <h3>
              {hour
                ? '이 시간대에 열린 면접방이 없어요'
                : date === dates.format(new Date())
                  ? '오늘 열린 면접방이 없어요'
                  : '이 날짜에 열린 면접방이 없어요'}
            </h3>
            <p>원하는 시간대가 있다면 개설 요청을 남겨 주세요.</p>
            <Button variant='dark' onClick={request}>
              개설 요청하기
            </Button>
          </div>
        )}
      </section>
    );
  }
  return (
    <>
      <div className={styles.row}>
        {!selectedRole && (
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
        )}
        <TextField
          label='면접 날짜 (한국 시간)'
          type='date'
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setHour('');
          }}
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
      ) : filtered?.length ? (
        <div className={styles.grid}>
          {filtered.map((room) => (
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
