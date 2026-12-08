import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useEffectEvent, useState } from 'react';
import { Link, useBlocker, useParams } from 'react-router';
import {
  getCandidates,
  getQuestions,
  type PreparationQuestion,
  putQuestions,
} from '@/apis/preparationApi';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/common/TextField';
import { reservationPaths } from '@/constants/common/paths';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import * as styles from '../ReservationLayout.css';

export function MemberPreparation() {
  const roomId = Number(useParams().roomId);
  const email = useAuthStore((s) => s.email);
  const candidates = useQuery(
    {
      queryKey: ['preparation', email, roomId],
      enabled: !!email && Number.isSafeInteger(roomId) && roomId > 0,
      queryFn: ({ signal }) => getCandidates(roomId, signal),
      retry: false,
    },
    queryClient,
  );
  const [selected, select] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const blocker = useBlocker(busy);
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);
  const person =
    candidates.data?.find((p) => p.intervieweeId === selected) ??
    candidates.data?.[0];
  const code =
    axios.isAxiosError(candidates.error) &&
    candidates.error.response?.data?.code;
  const status = axios.isAxiosError(candidates.error)
    ? candidates.error.response?.status
    : undefined;
  const canShowDocuments =
    candidates.isSuccess ||
    (candidates.isRefetchError && (!status || status >= 500));
  return (
    <section className={styles.form}>
      <h1>면접 준비</h1>
      {blocker.state === 'blocked' && (
        <div role='alert'>
          작성 중인 질문을 확인해 주세요.{' '}
          <Button onClick={() => blocker.reset()}>계속 작성</Button>
          <Button onClick={() => blocker.proceed()}>나가기</Button>
        </div>
      )}
      <Link to={reservationPaths.mine}>내 예약</Link>
      {!Number.isSafeInteger(roomId) || roomId < 1 ? (
        <p>면접방 주소를 확인해 주세요.</p>
      ) : (
        candidates.isPending && <p>서류를 불러오고 있어요.</p>
      )}
      {candidates.isError && (
        <div role='alert'>
          {code === 'DOCUMENTS_NOT_OPEN'
            ? '서류 열람 시간이 아니에요.'
            : code === 'FORBIDDEN'
              ? '서류를 열람할 권한이 없어요.'
              : '서류를 불러오지 못했어요.'}{' '}
          <Button onClick={() => void candidates.refetch()}>다시 조회</Button>
        </div>
      )}
      {candidates.data?.length === 0 && <p>등록된 면접자가 없어요.</p>}
      {person && canShowDocuments && (
        <>
          <label>
            면접자 선택{' '}
            <select
              disabled={busy}
              value={person.intervieweeId}
              onChange={(e) => select(Number(e.target.value))}
            >
              {candidates.data?.map((p) => (
                <option key={p.intervieweeId} value={p.intervieweeId}>
                  {p.nickname}
                </option>
              ))}
            </select>
          </label>
          <h2>{person.nickname}의 서류</h2>
          <p>{person.activityLevel.name}</p>
          {person.coverLetters.map((letter) => (
            <p key={letter.content}>{letter.content}</p>
          ))}
          {person.experiences.map((exp) => (
            <article key={JSON.stringify(exp)}>
              <h3>{exp.title}</h3>
              <p>
                {exp.role} · {exp.startMonth} ~ {exp.endMonth ?? '현재'}
              </p>
              <p>{exp.description}</p>
            </article>
          ))}
          {person.portfolios.map((file) => (
            <p key={file.fileName}>
              {/^https:\/\//i.test(file.downloadUrl) &&
              Date.parse(file.expiresAt) > Date.now() ? (
                <a
                  href={file.downloadUrl}
                  rel='noreferrer'
                  target='_blank'
                  onClick={(e) => {
                    if (Date.parse(file.expiresAt) <= Date.now()) {
                      e.preventDefault();
                      void candidates.refetch();
                    }
                  }}
                >
                  {file.fileName}
                </a>
              ) : (
                <Button onClick={() => void candidates.refetch()}>
                  {file.fileName} 링크 갱신
                </Button>
              )}
            </p>
          ))}
          <CandidateQuestions
            key={JSON.stringify([email, roomId, person.intervieweeId])}
            roomId={roomId}
            id={person.intervieweeId}
            onBusy={setBusy}
          />
        </>
      )}
    </section>
  );
}

type EditorQuestion = PreparationQuestion & { rowId: string };
function CandidateQuestions({
  roomId,
  id,
  onBusy,
}: {
  roomId: number;
  id: number;
  onBusy: (value: boolean) => void;
}) {
  const email = useAuthStore((s) => s.email);
  const key = ['preparation', email, roomId, id, 'questions'];
  const query = useQuery(
    {
      queryKey: key,
      queryFn: async ({ signal }) =>
        (await getQuestions(roomId, id, signal)).map((q) => ({
          ...q,
          rowId: crypto.randomUUID(),
        })),
      retry: false,
    },
    queryClient,
  );
  useEffect(() => () => onBusy(false), [onBusy]);
  const [draft, setDraft] = useState<EditorQuestion[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const items = draft ?? query.data ?? [];
  function change(next: EditorQuestion[]) {
    setDraft(next);
    onBusy(true);
    setMessage('저장 전');
  }
  async function save() {
    if (!draft || saving) return;
    if (draft.some((q) => !q.question.trim() || !q.intent.trim())) {
      setMessage('질문과 의도를 모두 입력해 주세요.');
      return;
    }
    setSaving(true);
    try {
      const saved = await putQuestions(
        roomId,
        id,
        draft.map(({ question, intent, answerGuide }) => ({
          question,
          intent,
          answerGuide,
        })),
      );
      queryClient.setQueryData(
        key,
        saved.map((q, i) => ({
          ...q,
          rowId: draft[i]?.rowId ?? crypto.randomUUID(),
        })),
      );
      setDraft(null);
      onBusy(false);
      setMessage('저장했어요.');
    } catch {
      setMessage('저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }
  const autoSave = useEffectEvent(save);
  useEffect(() => {
    if (!draft) return;
    const timer = window.setTimeout(() => void autoSave(), 800);
    return () => window.clearTimeout(timer);
  }, [draft]);
  if (query.isError)
    return (
      <div role='alert'>
        준비 질문 조회에 실패했어요.{' '}
        <Button onClick={() => void query.refetch()}>다시 조회</Button>
      </div>
    );
  if (query.isPending) return <p>준비 질문을 불러오고 있어요.</p>;
  return (
    <section>
      <h2>준비 질문</h2>
      <fieldset disabled={saving}>
        {items.map((q, index) => (
          <div key={q.rowId}>
            {(
              [
                ['question', '질문'],
                ['intent', '의도'],
                ['answerGuide', '모범 답변 방향'],
              ] as const
            ).map(([field, label]) => (
              <TextField
                key={field}
                label={label}
                value={q[field] ?? ''}
                onChange={(e) =>
                  change(
                    items.map((row, i) =>
                      i === index ? { ...row, [field]: e.target.value } : row,
                    ),
                  )
                }
              />
            ))}
            <Button onClick={() => change(items.filter((_, i) => i !== index))}>
              질문 삭제
            </Button>
          </div>
        ))}
        <Button
          onClick={() =>
            change([
              ...items,
              { rowId: crypto.randomUUID(), question: '', intent: '' },
            ])
          }
        >
          질문 추가
        </Button>
        <Button disabled={!draft} onClick={() => void save()}>
          저장
        </Button>
        {draft && (
          <Button
            onClick={() => {
              setDraft(null);
              onBusy(false);
              setMessage('');
            }}
          >
            수정 취소
          </Button>
        )}
      </fieldset>
      <p role='status'>{message}</p>
    </section>
  );
}
