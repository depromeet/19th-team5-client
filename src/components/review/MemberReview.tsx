import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { getEvaluationStatus, getResult } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { ResultComments } from '@/pages/received-review/components/ResultComments';
import { ResultKeywords } from '@/pages/received-review/components/ResultKeywords';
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
        ? '피드백 집계 중이에요.'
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

export function MemberResult({ id }: { id: string }) {
  const { data, notice } = useMemberReview(id, 'result', getResult);
  if (notice || !data) return <section>{notice}</section>;
  return (
    <article className={styles.sheet}>
      <h1>{data.room.title}</h1>
      <time dateTime={data.room.startsAt}>
        {new Date(data.room.startsAt).toLocaleString('ko-KR', {
          timeZone: 'Asia/Seoul',
        })}
      </time>
      <MemberFeedback data={data} />
      <h2>내가 받은 질문</h2>
      {!data.questions.length && <p>표시할 질문이 없어요.</p>}
      {data.questions.map((q) => (
        <details key={JSON.stringify(q)}>
          <summary>{q.question}</summary>
          <p>질문 의도 · {q.intent}</p>
          {q.answerGuide && <p>모범 답변 방향 · {q.answerGuide}</p>}
        </details>
      ))}
      {data.activityLevel?.name && <p>활동 레벨 · {data.activityLevel.name}</p>}
      <p>면접권 {data.ticketBalance}장</p>
    </article>
  );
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

export function MemberFeedback({
  data,
}: {
  data: Awaited<ReturnType<typeof getResult>>;
}) {
  return (
    <>
      <ResultKeywords
        keywords={data.keywords.map((k) => ({
          label: k.label,
          count: k.count,
          positive: k.type === 'GOOD',
          icon: k.type === 'GOOD' ? 'example' : 'improvement',
        }))}
      />
      <ResultComments
        comments={data.comments.map((c) => ({
          id: c.interviewerLabel,
          author: c.interviewerLabel,
          text: c.text,
        }))}
      />
    </>
  );
}
