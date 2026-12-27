import {
  IconBracketLeftArrowRightLine,
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { iconButton } from '@/components/common/IconButton.css';
import { Tabs } from '@/components/common/Tabs';
import { myPagePaths } from '@/constants/common/paths';
import { partLabels } from '@/constants/interview-room/parts';
import type { RoomParticipant } from '@/hooks/waiting-room/roomSnapshot';
import { commonQuestions } from '@/mocks/interview-room/questions';
import { MemoEditor } from '@/pages/interview-room/components/MemoEditor';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  getMemoKey,
  useInterviewMemoStore,
} from '@/stores/interview-room/interviewMemoStore';
import type { InterviewMemo } from '@/types/interview-room/memo';
import {
  getNextStoredFreeMemoNumber,
  markAmbiguousNicknames,
  saveInterviewMemo,
} from '@/utils/interviewMemoStorage';
import * as styles from './InterviewerControls.css';
import { getWrittenQuestions } from './MemberWrittenQuestions';

type Source = 'common' | 'custom';
type Selection = { source: Source; index: number };
const first: Selection = { source: 'common', index: 0 };
export function InterviewerControls({
  roomId,
  selfId,
  members,
  onQuestion,
  onFinish,
  dock,
}: {
  roomId: string;
  selfId: string;
  members: readonly RoomParticipant[];
  onQuestion: (id: string, text: string) => void;
  onFinish: () => void;
  dock: (button: ReactNode) => ReactNode;
}) {
  const [target, setTarget] = useState('');
  const [memoTab, setMemoTab] = useState(false);
  const [selections, setSelections] = useState<Record<string, Selection>>({});
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const candidates = members.filter((p) => p.role === 'INTERVIEWEE');
  const person = target
    ? candidates.find((p) => p.participantId === target)
    : candidates[0];
  const id = person?.participantId ?? '';
  const selection = selections[id] ?? first;
  const { source } = selection;
  const email = useAuthStore((s) => s.email);
  // 평가표는 메모를 닉네임으로 잇는다. 면접 중 닉네임이 겹치면 누구의 메모인지 알 수 없다.
  const duplicated = candidates
    .map((p) => p.nickname)
    .filter((nickname, index, all) => all.indexOf(nickname) !== index);
  const duplicatedKey = JSON.stringify([...new Set(duplicated)].sort());
  useEffect(() => {
    const nicknames: string[] = JSON.parse(duplicatedKey);
    if (email && nicknames.length > 0)
      markAmbiguousNicknames(email, roomId, nicknames);
  }, [email, roomId, duplicatedKey]);
  const sheet = useQuery(
    {
      queryKey: ['waiting-room', email, Number(roomId), 'written-questions'],
      queryFn: ({ signal }) => getWrittenQuestions(Number(roomId), signal),
      enabled: !!person && !!email,
      retry: false,
    },
    queryClient,
  );
  // 질문지의 면접자 ID는 예약 ID다. 두 목록에서 닉네임이 유일할 때만 연결한다.
  const matches =
    sheet.data?.candidates.filter((c) => c.label === person?.nickname) ?? [];
  const candidate =
    matches.length === 1 &&
    candidates.filter((p) => p.nickname === person?.nickname).length === 1
      ? matches[0]
      : undefined;
  const custom = candidate
    ? (sheet.data?.questionsByCandidate[candidate.id] ?? [])
    : [];
  const questions = source === 'common' ? commonQuestions : custom;
  const index = Math.min(selection.index, Math.max(0, questions.length - 1));
  const question = questions[index];
  const questionKey = JSON.stringify([id, source, index]);
  const text = edits[questionKey] ?? question?.text ?? '';
  const book = JSON.stringify([roomId, selfId]);
  const memos = useInterviewMemoStore((s) => s.memos[book]?.[id]);
  const save = useInterviewMemoStore((s) => s.saveMemo);
  const history = Object.values(memos ?? {});
  const part = memoTab ? 'free' : source;
  // 자유 메모는 늘 새로 쓴다. 브라우저에 남은 번호와 겹치지 않게 둘 중 큰 번호 다음으로 둔다.
  const questionNumber = memoTab
    ? Math.max(
        1 +
          Math.max(
            0,
            ...history
              .filter((m) => m.part === 'free')
              .map((m) => m.questionNumber),
          ),
        email && person
          ? getNextStoredFreeMemoNumber(email, roomId, person.nickname)
          : 1,
      )
    : index + 1;
  const key = getMemoKey({ part, questionNumber });
  const draftKey = JSON.stringify([id, key]);
  const saved = memos?.[key]?.text ?? '';
  const draft = drafts[draftKey] ?? saved;
  function select(source: Source, index: number) {
    setMemoTab(false);
    setSelections((current) => ({ ...current, [id]: { source, index } }));
  }
  return (
    <BottomSheet isOpen onRequestClose={() => {}} aria-label='면접관 질문 카드'>
      <BottomSheet.Header className={styles.header}>
        <BottomSheet.CandidateTabs
          candidates={candidates.map((p) => ({
            id: p.participantId,
            name: p.nickname,
          }))}
          selectedId={id}
          onSelect={setTarget}
        />
        <div className={styles.actions}>
          <Button variant='secondary' onClick={onFinish}>
            면접 종료하기
          </Button>
          <Link
            aria-label='내 예약으로 나가기'
            to={myPagePaths.schedule}
            className={iconButton({ variant: 'filled', size: 'large' })}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </Link>
        </div>
      </BottomSheet.Header>
      <Tabs aria-label='질문과 메모'>
        <Tabs.Item
          selected={!memoTab && source === 'common'}
          onClick={() => select('common', source === 'common' ? index : 0)}
        >
          공통 질문 {commonQuestions.length}
        </Tabs.Item>
        <Tabs.Item
          selected={!memoTab && source === 'custom'}
          onClick={() => select('custom', source === 'custom' ? index : 0)}
        >
          개별 질문 {custom.length}
        </Tabs.Item>
        <Tabs.Item selected={memoTab} onClick={() => setMemoTab(true)}>
          메모
        </Tabs.Item>
      </Tabs>
      <BottomSheet.Body
        sidebar={
          <MemoEditor
            label={`Q${questionNumber}`}
            value={draft}
            canSave={!!id && draft.trim() !== saved}
            onChange={(value) =>
              setDrafts((d) => ({ ...d, [draftKey]: value }))
            }
            onSave={() => {
              const memo: InterviewMemo = { part, questionNumber, text: draft };
              save(book, id, memo);
              // 평가표 화면에서 다시 보도록 브라우저에도 남긴다. 닉네임이 겹치면 남기지 않는다.
              if (email && person && !duplicated.includes(person.nickname))
                saveInterviewMemo(email, roomId, person.nickname, {
                  ...memo,
                  title: memoTab ? partLabels.free.title : question?.text,
                });
            }}
          />
        }
      >
        <BottomSheet.Panel className={styles.panel}>
          {memoTab ? (
            <div className={styles.history}>
              {history.length
                ? history.map((m) => (
                    <p key={getMemoKey(m)}>
                      <strong>
                        {m.part === 'common'
                          ? '공통 질문'
                          : m.part === 'custom'
                            ? '개별 질문'
                            : '메모'}{' '}
                        {m.questionNumber}
                      </strong>{' '}
                      {m.text}
                    </p>
                  ))
                : '아직 저장한 메모가 없어요.'}
            </div>
          ) : question ? (
            <>
              <div className={styles.row}>
                <textarea
                  rows={2}
                  aria-label='질문'
                  maxLength={2000}
                  value={text}
                  className={styles.question}
                  onChange={(e) =>
                    setEdits({ ...edits, [questionKey]: e.target.value })
                  }
                />
                <span>
                  {index + 1} / {questions.length}
                </span>
                <IconButton
                  variant='filled'
                  aria-label='이전 질문'
                  disabled={index === 0}
                  onClick={() => select(source, index - 1)}
                >
                  <IconChevronLeftLine aria-hidden='true' />
                </IconButton>
                <IconButton
                  variant='filled'
                  aria-label='다음 질문'
                  disabled={index + 1 >= questions.length}
                  onClick={() => select(source, index + 1)}
                >
                  <IconChevronRightLine aria-hidden='true' />
                </IconButton>
              </div>
              <p>의도 · {question.intent}</p>
            </>
          ) : sheet.isError ? (
            <p role='alert'>
              질문지를 불러오지 못했어요.{' '}
              <Button onClick={() => void sheet.refetch()}>다시 조회</Button>
            </p>
          ) : (
            <p>
              {sheet.isFetching
                ? '질문지를 불러오고 있어요.'
                : '선택한 면접자에게 표시할 개별 질문이 없어요.'}
            </p>
          )}
          <div className={styles.dock}>
            {dock(
              <Button
                className={styles.sendButton}
                disabled={
                  person?.state !== 'CONNECTED' || !question || !text.trim()
                }
                onClick={() => onQuestion(id, text.trim())}
              >
                질문 보내기
              </Button>,
            )}
          </div>
        </BottomSheet.Panel>
      </BottomSheet.Body>
    </BottomSheet>
  );
}
