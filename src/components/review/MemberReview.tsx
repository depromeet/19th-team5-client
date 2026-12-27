import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { getEvaluationStatus } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { MemberEvaluationForm } from '@/pages/write-review/components/MemberEvaluationForm';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import * as styles from './ReviewLayout.css';

export function useMemberReview<T>(
  id: string,
  kind: string,
  fetch: (id: string, signal: AbortSignal) => Promise<T>,
) {
  const email = useAuthStore((state) => state.email);
  const valid = /^[1-9]\d*$/.test(id);
  const query = useQuery(
    {
      queryKey: ['review', email, kind, id],
      enabled: !!email && valid,
      retry: false,
      queryFn: ({ signal }) => fetch(id, signal),
    },
    queryClient,
  );
  let notice: ReactNode;
  if (!email) notice = <Link to='/login'>로그인 후 확인해 주세요.</Link>;
  else if (!valid) notice = '조회할 면접 정보를 찾을 수 없어요.';
  else if (query.isError) {
    const { code, status } = getApiErrorInfo(query.error);
    const message =
      code === 'RESULT_NOT_READY'
        ? '아직 결과가 열리지 않았어요. 면접관이 모두 평가를 마치면 바로, 늦어도 면접 당일 자정에 열려요.'
        : status === 403
          ? '조회 권한이 없어요.'
          : status === 404
            ? '면접 정보를 찾을 수 없어요.'
            : '조회에 실패했어요.';
    notice = (
      <div role='status'>
        {message}{' '}
        <Button onClick={() => void query.refetch()}>다시 조회</Button>
      </div>
    );
  } else if (!query.data) notice = '불러오는 중이에요.';
  return { data: query.data, notice, refetch: query.refetch, email };
}

export function MemberEvaluations({ id }: { id: string }) {
  const [selected, select] = useState<number>();
  const [message, setMessage] = useState('');
  const { data, notice, refetch, email } = useMemberReview(
    id,
    'evaluations',
    getEvaluationStatus,
  );
  if (notice || !data) return <section>{notice}</section>;
  const person = data.interviewees.find(
    (person) => person.intervieweeId === selected && !person.submitted,
  );
  return (
    <section className={styles.sheet}>
      <h1>평가 현황</h1>
      <p>
        제출 기한 ·{' '}
        {new Date(data.deadline).toLocaleString('ko-KR', {
          timeZone: 'Asia/Seoul',
        })}
      </p>
      {!data.interviewees.length && <p>평가할 면접자가 없어요.</p>}
      {data.interviewees.map((person) => (
        <p key={person.intervieweeId}>
          <span>
            {person.nickname} · {person.submitted ? '제출 완료' : '미제출'}
          </span>
          {!person.submitted && (
            <Button
              onClick={() => {
                select(person.intervieweeId);
                setMessage('');
              }}
            >
              평가 작성
            </Button>
          )}
        </p>
      ))}
      {message && <p role='status'>{message}</p>}
      {person && (
        <MemberEvaluationForm
          key={`${email}:${id}:${person.intervieweeId}`}
          roomId={id}
          intervieweeId={person.intervieweeId}
          deadline={data.deadline}
          refresh={async () => (await refetch()).isSuccess}
          onSubmitted={(message) => {
            if (useAuthStore.getState().email !== email) return;
            queryClient.setQueryData<typeof data>(
              ['review', email, 'evaluations', id],
              (current) =>
                current && {
                  ...current,
                  interviewees: current.interviewees.map((item) =>
                    item.intervieweeId === person.intervieweeId
                      ? { ...item, submitted: true }
                      : item,
                  ),
                },
            );
            setMessage(message);
            void refetch();
          }}
        />
      )}
    </section>
  );
}
