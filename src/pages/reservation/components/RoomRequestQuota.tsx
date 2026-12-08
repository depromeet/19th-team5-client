import { useQuery } from '@tanstack/react-query';
import { getRequestQuota } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';

export function RoomRequestQuota() {
  const email = useAuthStore((s) => s.email);
  const quota = useQuery(
    {
      queryKey: ['room-requests', email, 'quota'],
      enabled: !!email,
      queryFn: ({ signal }) => getRequestQuota(signal),
      retry: false,
    },
    queryClient,
  );
  if (quota.isPending)
    return <p role='status'>요청 가능 횟수를 확인하고 있어요.</p>;
  if (quota.isError)
    return (
      <div role='alert'>
        요청 가능 횟수를 불러오지 못했어요.{' '}
        <Button onClick={() => void quota.refetch()}>다시 시도</Button>
      </div>
    );
  const reset = Date.parse(quota.data.resetsAt);
  return (
    <section className={styles.info}>
      <h2 className={styles.sectionTitle}>
        이번 주 {quota.data.remaining}회 남음
      </h2>
      <p>
        주 {quota.data.limit}회까지 요청할 수 있어요. 다음 초기화는{' '}
        {formatRoomDate(reset)} {formatRoomTime(reset)}예요.
      </p>
    </section>
  );
}
