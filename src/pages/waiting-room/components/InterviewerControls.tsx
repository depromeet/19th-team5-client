import {
  IconBracketLeftArrowRightLine,
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { FloatingError } from '@/components/common/ReadError';
import { Tabs } from '@/components/common/Tabs';
import { Tag } from '@/components/common/Tag';
import { partLabels } from '@/constants/interview-room/parts';
import type { RoomParticipant } from '@/hooks/waiting-room/roomSnapshot';
import { commonQuestions } from '@/mocks/interview-room/questions';
import { MemoEditor } from '@/pages/interview-room/components/MemoEditor';
import * as memoStyles from '@/pages/interview-room/components/MemoHistory.css';
import { failedReads, queryClient } from '@/queries/queryClient';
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
const memoLabels = {
  common: '공통 질문',
  custom: '개별 질문',
  free: '자유 메모',
};

/**
 * 면접관 질문 카드. 공통·개별 질문을 골라 면접자에게 보내고 메모를 남긴다.
 * 질문은 면접 시작 전에 쓴 그대로 보내며, 면접 중에는 고칠 수 없다(정책 QST-01).
 */
export function InterviewerControls({
  roomId,
  selfId,
  members,
  isSending,
  onQuestion,
  onExit,
  dock,
}: {
  roomId: string;
  selfId: string;
  members: readonly RoomParticipant[];
  /** 보낸 질문을 서버가 저장하는 중이면 다음 질문을 보낼 수 없다. */
  isSending: boolean;
  onQuestion: (id: string, text: string) => void;
  /** 나가기 아이콘을 누르면 상위에서 면접 종료 확인창을 띄운다. */
  onExit: () => void;
  dock: (button: ReactNode) => ReactNode;
}) {
  const [target, setTarget] = useState('');
  const [memoTab, setMemoTab] = useState(false);
  const [selections, setSelections] = useState<Record<string, Selection>>({});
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
    },
    queryClient,
  );
  // 질문지의 면접자 ID는 예약 ID다. 두 목록에서 닉네임이 유일할 때만 연결한다.
  const failures = failedReads(sheet);
  const matches = failures.length
    ? []
    : (sheet.data?.candidates.filter((c) => c.label === person?.nickname) ??
      []);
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
  const text = question?.text.trim() ?? '';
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
          <IconButton
            variant='filled'
            size='large'
            aria-label='면접 종료하기'
            onClick={onExit}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </IconButton>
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
            history.length ? (
              <ul className={[memoStyles.list, styles.history].join(' ')}>
                {history.map((m) => (
                  <li key={getMemoKey(m)} className={memoStyles.item}>
                    <Tag tone='gray'>
                      {memoLabels[m.part]} {m.questionNumber}
                    </Tag>
                    <p className={memoStyles.text}>{m.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={memoStyles.empty}>아직 저장한 메모가 없어요.</p>
            )
          ) : question ? (
            <>
              <div className={styles.row}>
                <p className={styles.question}>{question.text}</p>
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
              {question.intent && (
                <p className={styles.intent}>의도 · {question.intent}</p>
              )}
            </>
          ) : failures.length ? (
            <FloatingError
              queries={failures}
              title='질문지를 불러오지 못했어요.'
            />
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
                disabled={person?.state !== 'CONNECTED' || !text || isSending}
                onClick={() => onQuestion(id, text)}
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
