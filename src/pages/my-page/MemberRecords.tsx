import { IconChevronRightLine } from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiClient } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Glyph } from '@/components/common/Glyph';
import { Tag } from '@/components/common/Tag';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { ReceivedReview } from '@/types/review';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
import * as styles from './MyPage.css';
import { PeriodSelect, periodStart } from './PeriodSelect';

type Attendance = {
  id: number;
  role: 'INTERVIEWEE' | 'INTERVIEWER';
  status: string;
  room: { title: string; startsAt: string };
};
export function MemberRecords() {
  const email = useAuthStore((state) => state.email);
  const now = useNow();
  const reservations = useMemberReservations();
  const records = useQuery(
    {
      queryKey: ['reservations', email, 'ATTENDED'],
      enabled: !!email,
      queryFn: async ({ signal }) =>
        (
          await apiClient.get<{ items: Attendance[] }>('/api/v1/reservations', {
            params: { status: 'ATTENDED' },
            signal,
          })
        ).data.items,
      retry: false,
    },
    queryClient,
  );

  const next = reservations.data
    ?.filter(
      (r) =>
        r.status === 'RESERVED' &&
        r.role === 'INTERVIEWEE' &&
        Date.parse(r.room.startsAt) > now,
    )
    .sort(
      (a, b) => Date.parse(a.room.startsAt) - Date.parse(b.room.startsAt),
    )[0];
  const items = records.data
    ?.filter((r) => r.status === 'ATTENDED' && r.role === 'INTERVIEWEE')
    .map(({ id, room }) => ({
      id: String(id),
      title: room.title,
      startsAt: Date.parse(room.startsAt),
    }))
    .sort((a, b) => b.startsAt - a.startsAt);
  if (!records.isSuccess)
    return (
      <section className={styles.panel}>
        <h1>면접 기록</h1>
        {records.isPending ? (
          <p role='status'>기록을 불러오고 있어요.</p>
        ) : (
          <div role='alert'>
            면접 기록을 불러오지 못했어요.{' '}
            <Button onClick={() => void records.refetch()}>다시 조회</Button>
          </div>
        )}
      </section>
    );
  return (
    <RecordList
      now={now}
      items={items ?? []}
      next={
        next && {
          title: next.room.title,
          startsAt: Date.parse(next.room.startsAt),
          opensAt: Date.parse(next.waitingRoomOpensAt),
        }
      }
      upcomingReady={reservations.isSuccess}
    />
  );
}
type RoomInfo = { title: string; startsAt: number; job?: string };
type HistoryItem = RoomInfo & {
  id: string;
  recording?: boolean;
  review?: ReceivedReview | null;
};
const monthLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
});
export function RecordList({
  now,
  items,
  next,
  upcomingReady = true,
}: {
  now: number;
  items: HistoryItem[];
  next?: RoomInfo & { opensAt?: number };
  upcomingReady?: boolean;
}) {
  const [months, setMonths] = useState(3);
  const start = periodStart(now, months);
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    if (item.startsAt < start) continue;
    const month = monthLabel.format(item.startsAt);
    const group = groups.get(month);
    if (group) group.push(item);
    else groups.set(month, [item]);
  }
  return (
    <section className={styles.panel}>
      <header className={styles.stack}>
        <h1>면접 기록</h1>
        <p className={styles.muted}>면접자로 참여한 면접을 모아볼 수 있어요.</p>
      </header>
      {next ? (
        <article className={styles.banner}>
          <div className={styles.row}>
            <div className={styles.stack}>
              <strong>다가오는 면접</strong>
              <h2>
                {formatRoomDate(next.startsAt)} {formatRoomTime(next.startsAt)}{' '}
                · {next.job && `${next.job} · `}면접자
              </h2>
              <p className={styles.muted}>
                {next.title} ·{' '}
                {next.opensAt ? formatRoomTime(next.opensAt) : '시작 15분 전'}
                부터 입장할 수 있어요.
              </p>
            </div>
            <Link
              className={button({ variant: 'dark' })}
              to={myPagePaths.schedule}
            >
              예약 캘린더 보기
            </Link>
          </div>
        </article>
      ) : (
        upcomingReady && (
          <div className={styles.banner}>
            <div className={styles.row}>
              <strong>아직 예약한 면접이 없어요</strong>
              <Link className={button()} to={reservationPaths.rooms}>
                면접방 예약하러 가기
              </Link>
            </div>
          </div>
        )
      )}
      <div className={styles.row}>
        <h2>지난 면접</h2>
        {items.length > 0 && (
          <PeriodSelect months={months} onChange={setMonths} />
        )}
      </div>
      {!groups.size && (
        <div className={styles.empty}>
          <Glyph name='resultEnvelope' />
          {items.length ? (
            <>
              <p>선택한 기간에 면접 기록이 없어요.</p>
              <Button variant='outline' onClick={() => setMonths(0)}>
                전체 기간 보기
              </Button>
            </>
          ) : (
            <p>아직 면접 기록이 없어요.</p>
          )}
        </div>
      )}
      {Array.from(groups, ([month, rooms]) => (
        <section key={month} className={styles.stack}>
          <p className={styles.muted}>
            {month} · {rooms.length}개
          </p>
          {rooms.map((room) => (
            <Link
              key={room.id}
              className={styles.record}
              to={myPagePaths.record(room.id)}
            >
              <time dateTime={new Date(room.startsAt).toISOString()}>
                {formatRoomDate(room.startsAt)}
                <br />
                {formatRoomTime(room.startsAt)}
              </time>
              <div className={styles.stack}>
                <strong>{room.job && `${room.job} · `}면접자</strong>
                <span className={styles.muted}>
                  {room.title}
                  {room.recording && ' · 녹음 있음'}
                </span>
                {room.review !== undefined && (
                  <div className={styles.tags}>
                    {room.review ? (
                      room.review.keywords.map((k) => (
                        <Tag key={k.label} tone={k.positive ? 'green' : 'red'}>
                          {k.label}
                        </Tag>
                      ))
                    ) : (
                      <Tag tone='gray'>피드백 기다리는 중</Tag>
                    )}
                  </div>
                )}
              </div>
              <IconChevronRightLine size={20} aria-hidden />
            </Link>
          ))}
        </section>
      ))}
    </section>
  );
}
