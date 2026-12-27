import { IconChevronRightLine } from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiClient } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { Glyph } from '@/components/common/Glyph';
import { Tag } from '@/components/common/Tag';
import { myPagePaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { ReceivedReview } from '@/types/review';
import { isOnDemand, roomTimestamp } from '@/utils/memberBooking';
import {
  formatRoomTime,
  interviewDuration,
  recordDate,
} from '@/utils/reservation';
import { RecordPeriodSelect } from './components/RecordPeriodSelect';
import * as styles from './MyPage.css';
import { periodStart } from './PeriodSelect';

type Attendance = {
  id: number;
  role: 'INTERVIEWEE' | 'INTERVIEWER';
  status: string;
  room: {
    title: string;
    startsAt: string | null;
    endsAt?: string | null;
    scheduleType?: 'REGULAR' | 'ON_DEMAND';
    status: string;
  };
};
export function MemberRecords() {
  const email = useAuthStore((state) => state.email);
  const now = useNow();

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

  const items = records.data
    ?.filter(
      (r) =>
        r.status === 'ATTENDED' &&
        r.role === 'INTERVIEWEE' &&
        r.room.status === 'FINISHED',
    )
    .flatMap(({ id, room }) => {
      const end = roomTimestamp(room.endsAt);
      const startsAt =
        roomTimestamp(room.startsAt) ??
        (isOnDemand(room) && end !== undefined
          ? end - interviewDuration
          : undefined);
      return startsAt === undefined
        ? []
        : [{ id: String(id), title: room.title, startsAt }];
    })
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
  return <RecordList now={now} items={items ?? []} />;
}
type RoomInfo = { title: string; startsAt: number };
type HistoryItem = RoomInfo & {
  id: string;
  recording?: boolean;
  review?: ReceivedReview | null;
};
export function RecordList({
  now,
  items,
}: {
  now: number;
  items: HistoryItem[];
}) {
  const [months, setMonths] = useState(3);
  const start = periodStart(now, months);
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    if (item.startsAt < start) continue;
    const day = recordDate(item.startsAt).slice(2);
    const group = groups.get(day);
    if (group) group.push(item);
    else groups.set(day, [item]);
  }
  return (
    <section className={styles.recordsPanel}>
      <header className={styles.row}>
        <h1>면접 기록</h1>
        {items.length > 0 && (
          <RecordPeriodSelect months={months} onChange={setMonths} />
        )}
      </header>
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
            <>
              <p>아직 면접 기록이 없어요.</p>
              <span>
                면접에 참여하면 받은 피드백과 질문 기록이 여기에 쌓여요.
              </span>
            </>
          )}
        </div>
      )}
      {Array.from(groups, ([day, rooms]) => (
        <section key={day} className={styles.group}>
          <p className={styles.muted}>
            {day} · {rooms.length}개
          </p>
          {rooms.map((room) => (
            <Link
              key={room.id}
              className={styles.record}
              to={myPagePaths.record(room.id)}
            >
              <time dateTime={new Date(room.startsAt).toISOString()}>
                {formatRoomTime(room.startsAt)}
              </time>
              <div className={styles.stack}>
                <strong>면접자로 참여</strong>
                <span className={styles.muted}>
                  {room.title}
                  {room.recording && ' · 녹음 있음'}
                </span>
                {room.review !== undefined && (
                  <div className={styles.tags}>
                    {room.review ? (
                      room.review.keywords.map((k) => (
                        <Tag
                          key={k.label}
                          tone={k.positive ? 'violet' : 'outline'}
                        >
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
