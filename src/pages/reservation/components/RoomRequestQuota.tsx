import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { getRequestQuota, submitRoomRequest } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { TextArea } from '@/components/common/TextArea';
import { TextField } from '@/components/common/TextField';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  formatRoomDate,
  formatRoomTime,
  requestHours,
} from '@/utils/reservation';
import * as styles from '../ReservationLayout.css';
import { filter } from './RoomCard.css';

export function RoomRequestQuota({
  onDone,
  initialDate = '',
  initialHour = '',
}: {
  onDone?: () => void;
  initialDate?: string;
  initialHour?: string;
} = {}) {
  const [date, setDate] = useState(initialDate);
  const [hour, setHour] = useState(initialHour);
  const [title, setTitle] = useState('');
  const [reason, setReason] = useState('');
  const email = useAuthStore((s) => s.email);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState<{
    title: string;
    startsAt: number;
  } | null>(null);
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
      <Dialog
        className={styles.dialog}
        isOpen
        onCancel={onDone}
        closedby='closerequest'
      >
        <Dialog.Header>
          {submitted
            ? '개설 요청이 완료되었어요'
            : '이번 주 요청권을 모두 사용했어요'}
        </Dialog.Header>
        <Dialog.Description>
          이번 주 남은 요청 {quota.data.remaining}회 · {formatRoomDate(reset)}{' '}
          {formatRoomTime(reset)} 초기화
        </Dialog.Description>
        <Dialog.Body>
          <dl className={styles.receiptFacts}>
            {submitted ? (
              <>
                <dt>방제</dt>
                <dd>{submitted.title}</dd>
                <dt>시간대</dt>
                <dd>
                  {formatRoomDate(submitted.startsAt)}{' '}
                  {formatRoomTime(submitted.startsAt)}
                </dd>
              </>
            ) : (
              <>
                <dt>이번 주 요청</dt>
                <dd>
                  {quota.data.used} / {quota.data.limit}
                </dd>
                <dt>다시 열리는 때</dt>
                <dd>
                  {formatRoomDate(reset)} {formatRoomTime(reset)}
                </dd>
              </>
            )}
          </dl>
        </Dialog.Body>
        <Dialog.Footer>
          <Button variant='dark' onClick={onDone}>
            확인
          </Button>
        </Dialog.Footer>
      </Dialog>
    );
  const selectedStart = Date.parse(`${date}T${hour}:00+09:00`);
  const validTime =
    selectedStart > Date.now() && selectedStart <= Date.now() + 14 * 86400000;
  return (
    <form
      className={onDone ? styles.columns : styles.form}
      onSubmit={async (event) => {
        event.preventDefault();
        if (saving || !quota.isSuccess || !quota.data.remaining) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        const title = String(fields.get('title')).trim();
        const reason = String(fields.get('reason')).trim();
        const startsAt = Date.parse(`${String(fields.get('start'))}:00+09:00`);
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
          setTitle('');
          setReason('');
          setSubmitted({ title, startsAt });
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
      <section className={onDone ? styles.form : styles.stack}>
        <TextField
          name='title'
          label={onDone ? '모의면접방 제목' : '방 제목'}
          placeholder='디자인 직무 면접'
          required
          maxLength={30}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        {onDone ? (
          <>
            <TextField
              type='date'
              label='희망 날짜 (한국 시간)'
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <fieldset className={styles.field}>
              <legend className={styles.legend}>시간대</legend>
              <div className={styles.chips}>
                {[
                  ...new Set([
                    ...requestHours.map((h) => `${h}:00`),
                    ...(initialHour ? [initialHour] : []),
                  ]),
                ]
                  .sort()
                  .map((time) => (
                    <button
                      type='button'
                      key={time}
                      className={filter}
                      aria-pressed={time === hour}
                      onClick={() => setHour(time)}
                    >
                      {time}
                    </button>
                  ))}
              </div>
            </fieldset>
            <input type='hidden' name='start' value={`${date}T${hour}`} />
          </>
        ) : (
          <label>
            시작 일시 (한국 시간)
            <input name='start' type='datetime-local' step={3600} required />
          </label>
        )}
        <TextArea
          name='reason'
          label='개설 요청 이유'
          placeholder='어떤 면접을 연습하고 싶은지, 방이 필요한 이유를 알려주세요.'
          required
          maxLength={100}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </section>
      <aside className={onDone ? styles.bordered : styles.stack}>
        {onDone && (
          <>
            <h3 className={styles.sectionTitle}>선택한 요청</h3>
            <dl className={styles.facts}>
              <dt>시간대</dt>
              <dd className={styles.value}>{hour || '미선택'}</dd>
            </dl>
          </>
        )}
        <div className={styles.info}>
          <h3 className={styles.sectionTitle}>
            이번 주 {quota.data.remaining}회 남음
          </h3>
          <p className={styles.muted}>
            개설 요청은 주 {quota.data.limit}회까지 가능해요.
          </p>
        </div>
        {quota.isError && reloadQuota}
        <Button
          type='submit'
          disabled={
            saving ||
            !quota.isSuccess ||
            !quota.data.remaining ||
            (!!onDone && (!title.trim() || !reason.trim() || !validTime))
          }
        >
          {onDone ? '모의면접방 개설 요청하기' : '개설 요청하기'}
        </Button>
        {onDone && (
          <p className={styles.muted}>
            {date && hour && !validTime
              ? '앞으로 14일 이내의 시간을 선택해 주세요.'
              : '방이 열린 후 참여할 역할을 선택해 주세요.'}
          </p>
        )}
        <p role='status'>{message}</p>
      </aside>
    </form>
  );
}
