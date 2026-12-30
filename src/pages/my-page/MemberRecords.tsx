import { IconChevronRightLine } from '@karrotmarket/react-monochrome-icon';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiClient } from '@/apis/client';
import type { MemberReservation as Attendance } from '@/apis/reservationApi';
import { getEvaluationStatus } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Glyph } from '@/components/common/Glyph';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { applyFinishedInterviews } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { isLegacyDemo, isOnDemand, roomTimestamp } from '@/utils/memberBooking';
import {
  formatRoomTime,
  interviewDuration,
  recordDate,
  seoulDayStart,
} from '@/utils/reservation';
import { RecordPeriodSelect } from './components/RecordPeriodSelect';
import * as styles from './MyPage.css';
import { periodStart } from './PeriodSelect';

function usePendingFeedback(attendance: Attendance[], now: number) {
  const email = useAuthStore((state) => state.email);
  // 마감은 한국 시각으로 종료 예정일에 정해진다. 지난 면접까지 방마다 조회하지 않는다.
  const today = seoulDayStart(now);
  const candidates = attendance.filter(
    ({ status, role, room }) =>
      status === 'ATTENDED' &&
      role === 'INTERVIEWER' &&
      room.status === 'FINISHED' &&
      !isLegacyDemo(room) &&
      (roomTimestamp(room.endsAt) ?? roomTimestamp(room.startsAt) ?? 0) >=
        today,
  );
  const statuses = useQueries(
    {
      queries: candidates.map(({ room }) => ({
        queryKey: ['review', email, 'evaluations', String(room.id)],
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          getEvaluationStatus(String(room.id), signal),
        retry: false,
      })),
    },
    queryClient,
  );
  const feedback = candidates.flatMap(({ room }, index) => {
    const status = statuses[index];
    const deadline = roomTimestamp(status.data?.deadline);
    if (status.isFetching) return [];
    if (
      status.isError ||
      (deadline !== undefined &&
        now < deadline &&
        status.data?.interviewees.some((person) => !person.submitted))
    ) {
      return [{ room, status }];
    }
    return [];
  });
  return { feedback, checking: statuses.some((status) => status.isFetching) };
}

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
      select: applyFinishedInterviews,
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
  return <RecordList now={now} items={items ?? []} attendance={records.data} />;
}
type RoomInfo = { title: string; startsAt: number };
type HistoryItem = RoomInfo & {
  id: string;
};
function RecordList({
  now,
  items,
  attendance,
}: {
  now: number;
  items: HistoryItem[];
  attendance: Attendance[];
}) {
  const [months, setMonths] = useState(3);
  const { feedback, checking } = usePendingFeedback(attendance, now);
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
      {checking && !groups.size && (
        <p role='status'>제출 현황을 확인하고 있어요.</p>
      )}
      {feedback.map(({ room, status }) => (
        <div className={styles.banner} key={room.id}>
          <div className={styles.row}>
            <strong>{room.title}</strong>
            {status.isError ? (
              <Button
                variant='outline'
                size='small'
                onClick={() => void status.refetch()}
              >
                제출 현황 다시 조회
              </Button>
            ) : (
              <Link
                className={button({ size: 'small' })}
                aria-label={`${room.title} 피드백 이어 쓰기`}
                to={`${interviewPaths.writeReview}?roomId=${room.id}`}
              >
                피드백 이어 쓰기
              </Link>
            )}
          </div>
        </div>
      ))}
      {!groups.size && !feedback.length && !checking && (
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
                <span className={styles.muted}>{room.title}</span>
              </div>
              <IconChevronRightLine size={20} aria-hidden />
            </Link>
          ))}
        </section>
      ))}
    </section>
  );
}
