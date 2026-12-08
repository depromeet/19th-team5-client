import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiClient } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { myPagePaths } from '@/constants/common/paths';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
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
  const [months, setMonths] = useState(3);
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
  const start = periodStart(Date.now(), months);
  const items = (records.isSuccess ? records.data : undefined)
    ?.filter(
      (r) =>
        r.status === 'ATTENDED' &&
        r.role === 'INTERVIEWEE' &&
        Date.parse(r.room.startsAt) >= start,
    )
    .sort((a, b) => Date.parse(b.room.startsAt) - Date.parse(a.room.startsAt));
  return (
    <section className={styles.panel}>
      <h1>면접 기록</h1>
      <PeriodSelect months={months} onChange={setMonths} />
      {records.isPending && <p role='status'>기록을 불러오고 있어요.</p>}
      {records.isError && (
        <div role='alert'>
          면접 기록을 불러오지 못했어요.{' '}
          <Button onClick={() => void records.refetch()}>다시 조회</Button>
        </div>
      )}
      {items?.length === 0 && <p>선택한 기간에 면접 기록이 없어요.</p>}
      {items?.map(({ id, room }) => (
        <Link
          key={id}
          className={styles.linkCard}
          to={myPagePaths.record(String(id))}
        >
          <strong>{room.title}</strong> ·{' '}
          {formatRoomDate(Date.parse(room.startsAt))}{' '}
          {formatRoomTime(Date.parse(room.startsAt))}
        </Link>
      ))}
    </section>
  );
}
