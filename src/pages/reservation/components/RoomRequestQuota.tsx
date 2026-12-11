import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { getRequestQuota, submitRoomRequest } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { TextArea } from '@/components/common/TextArea';
import { TextField } from '@/components/common/TextField';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';

export function RoomRequestQuota({ onDone }: { onDone?: () => void } = {}) {
  const email = useAuthStore((s) => s.email);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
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
  const reloadQuota = (
    <div role='alert'>
      요청 가능 횟수를 불러오지 못했어요.{' '}
      <Button onClick={() => void quota.refetch()}>다시 시도</Button>
    </div>
  );
  if (!quota.data) return reloadQuota;
  const reset = Date.parse(quota.data.resetsAt);
  if (onDone && (submitted || (quota.isSuccess && quota.data.remaining === 0)))
    return (
      <section className={styles.info}>
        <h2>
          {submitted
            ? '개설 요청이 완료되었어요'
            : '이번 주 요청권을 모두 사용했어요'}
        </h2>
        <p>
          이번 주 남은 요청 {quota.data.remaining}회 · {formatRoomDate(reset)}{' '}
          {formatRoomTime(reset)} 초기화
        </p>
        <Button onClick={onDone}>확인</Button>
      </section>
    );
  return (
    <section className={styles.info}>
      <h2 className={styles.sectionTitle}>
        이번 주 {quota.data.remaining}회 남음
      </h2>
      <p>
        주 {quota.data.limit}회까지 요청할 수 있어요. 다음 초기화는{' '}
        {formatRoomDate(reset)} {formatRoomTime(reset)}예요.
      </p>
      {quota.isError && reloadQuota}
      <form
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          if (saving || !quota.isSuccess || !quota.data.remaining) return;
          const form = event.currentTarget;
          const fields = new FormData(form);
          const title = String(fields.get('title')).trim();
          const reason = String(fields.get('reason')).trim();
          const startsAt = Date.parse(
            String(fields.get('start')) + ':00+09:00',
          );
          const now = Date.now();
          if (
            !title ||
            !reason ||
            !Number.isFinite(startsAt) ||
            startsAt % 3600000 !== 0 ||
            startsAt <= now ||
            startsAt > now + 14 * 86400000
          ) {
            setMessage(
              '제목과 사유를 입력하고 앞으로 14일 이내의 정시를 선택해 주세요.',
            );
            return;
          }
          setSaving(true);
          setMessage('');
          try {
            const result = await submitRoomRequest({
              title,
              reason,
              startsAt: new Date(startsAt).toISOString(),
            });
            queryClient.setQueryData(
              ['room-requests', email, 'quota'],
              result.quota,
            );
            form.reset();
            setSubmitted(true);
            setMessage('개설 요청을 접수했어요.');
          } catch (error) {
            const response = axios.isAxiosError(error)
              ? error.response
              : undefined;
            setMessage(
              response?.data?.code === 'ROOM_REQUEST_LIMIT_EXCEEDED'
                ? '이번 주 개설 요청 횟수를 모두 사용했어요.'
                : response && response.status >= 400 && response.status < 500
                  ? '개설 요청이 거절됐어요. 입력과 요청 가능 횟수를 확인해 주세요.'
                  : '접수 여부를 확인할 수 없어요. 다시 제출하기 전에 남은 횟수를 확인해 주세요.',
            );
            await quota.refetch();
          } finally {
            setSaving(false);
          }
        }}
      >
        <TextField name='title' label='방 제목' required maxLength={30} />
        <label>
          시작 일시 (한국 시간)
          <input name='start' type='datetime-local' step={3600} required />
        </label>
        <TextArea
          name='reason'
          label='개설 요청 이유'
          required
          maxLength={100}
        />
        <Button
          type='submit'
          disabled={saving || !quota.isSuccess || !quota.data.remaining}
        >
          개설 요청하기
        </Button>
        <p role='status'>{message}</p>
      </form>
    </section>
  );
}
