import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  type CandidateDocument,
  getCandidates,
  getQuestions,
} from '@/apis/preparationApi';
import { ErrorToast } from '@/components/common/ErrorToast';
import { FloatingError } from '@/components/common/ReadError';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { Candidate } from '@/types/question-sheet/candidate';

import type { QuestionDraft } from '@/types/question-sheet/questionDraft';
import { InterviewerQuestionPeek } from './InterviewerQuestionPeek';
import { MemberQuestionEditor } from './MemberQuestionEditor';

const careers: Record<string, string> = {
  UNDER_1Y: '신입',
  Y1_TO_3: '1–3년',
  OVER_3Y: '3년 이상',
};

function toCandidate(person: CandidateDocument): Candidate {
  return {
    id: String(person.intervieweeId),
    label: person.nickname,
    avatar:
      person.avatarId === 1
        ? 'boy'
        : person.avatarId === 2
          ? 'girl'
          : undefined,
    summary: [careers[person.careerLevel], person.activityLevel?.name]
      .filter(Boolean)
      .join(' · '),
    resume: person.coverLetters.map(({ content }) => ({ answer: content })),
    experiences: person.experiences,
    portfolios: person.portfolios.map(({ fileName, url, expiresAt }) => ({
      fileName,
      downloadUrl: url,
      expiresAt,
    })),
  };
}

export async function getWrittenQuestions(roomId: number, signal: AbortSignal) {
  const people = await getCandidates(roomId, signal);
  const questions = await Promise.all(
    people.map((person) => getQuestions(roomId, person.intervieweeId, signal)),
  );
  return {
    candidates: people.map(toCandidate),
    questionsByCandidate: Object.fromEntries(
      people.map((person, index) => [
        String(person.intervieweeId),
        (questions[index] ?? []).map((q, order) => ({
          id: `${person.intervieweeId}-${order}`,
          text: q.question,
          intent: q.intent,
          answerGuide: q.answerGuide ?? '',
        })),
      ]),
    ),
  };
}

/** 마이크 확인을 마친 면접관에게 사전 질문 작성과 확인을 제공한다. */
export function MemberWrittenQuestions({
  roomId,
  remainingSeconds,
  starting,
  className,
  isOpen,
  onOpen,
  onClose,
  onEdit,
  isEditing,
  isReady,
  intervieweeIds,
  closesAt,
  topOffset,
  headerAction,
  isReconnecting,
}: {
  roomId: string;
  remainingSeconds?: number;
  starting: boolean;
  className?: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onEdit: () => void;
  isEditing: boolean;
  isReady: boolean;
  intervieweeIds: string;
  closesAt: number;
  topOffset: number;
  headerAction: ReactNode;
  isReconnecting: boolean;
}) {
  const [closed, setClosed] = useState(false);
  const [editingCandidateId, setEditingCandidateId] = useState<string>();
  function startEditing(candidateId?: string) {
    setEditingCandidateId(candidateId);
    onEdit();
  }
  const email = useAuthStore((session) => session.email);
  const id = Number(roomId);
  const key = ['waiting-room', email, id, 'written-questions'];
  const savedDuringFetch = useRef<Record<string, QuestionDraft[]>>({});
  const sheet = useQuery(
    {
      queryKey: key,
      enabled: isReady && !!email,
      queryFn: async ({ signal }) => {
        // 갱신 도중 완료된 PUT 결과는 늦게 도착한 GET보다 우선한다.
        const writes: Record<string, QuestionDraft[]> = {};
        savedDuringFetch.current = writes;
        const result = await getWrittenQuestions(id, signal);
        for (const { id } of result.candidates) {
          if (writes[id]) result.questionsByCandidate[id] = writes[id];
        }
        return result;
      },

      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    queryClient,
  );
  // 참가자 ID는 목록 변경 감지에만 사용한다. 질문과 초안은 서류 API의 예약 ID로 구분한다.
  const previous = useRef({
    intervieweeIds,
    isOpen,
    isEditing,
    isReconnecting,
  });
  const [refreshError, setRefreshError] = useState(false);
  const { refetch, isFetching } = sheet;
  useEffect(() => {
    if (isReady && isFetching) return;
    const last = previous.current;
    previous.current = { intervieweeIds, isOpen, isEditing, isReconnecting };
    if (!isReady || starting || isReconnecting) return;
    if (
      last.intervieweeIds !== intervieweeIds ||
      last.isReconnecting ||
      (isOpen && !last.isOpen) ||
      (isEditing && !last.isEditing)
    ) {
      const manual = (isOpen && !last.isOpen) || (isEditing && !last.isEditing);
      setRefreshError(false);
      void refetch().then((result) => {
        if (manual && result.isRefetchError && !failedReads(result).length)
          setRefreshError(true);
      });
    }
  }, [
    intervieweeIds,
    isOpen,
    isEditing,
    isReconnecting,
    isReady,
    starting,
    isFetching,
    refetch,
  ]);

  const { code } = getApiErrorInfo(sheet.error);
  const errorMessage =
    code === 'DOCUMENTS_NOT_OPEN'
      ? '서류 열람 시간이 아니에요.'
      : code === 'FORBIDDEN'
        ? '서류를 열람할 권한이 없어요.'
        : '작성한 질문지를 불러오지 못했어요.';
  const failures = failedReads(sheet);
  const failure = failures.length ? (
    <FloatingError queries={failures} title={errorMessage} />
  ) : undefined;
  const data = failure ? undefined : sheet.data;
  function onSaved(candidateId: string, rows: QuestionDraft[]) {
    savedDuringFetch.current[candidateId] = rows;
    queryClient.setQueryData<Awaited<ReturnType<typeof getWrittenQuestions>>>(
      key,
      (current) =>
        current && {
          ...current,
          questionsByCandidate: {
            ...current.questionsByCandidate,
            [candidateId]: rows,
          },
        },
    );
  }
  if (!isReady) return null;
  return (
    <>
      {refreshError && (isOpen || isEditing) && (
        <ErrorToast>
          질문지를 갱신하지 못했어요. 기존 내용을 표시해요.
        </ErrorToast>
      )}
      {!starting && (
        <InterviewerQuestionPeek
          realWaitingRoom
          className={className}
          candidates={data?.candidates ?? []}
          counts={Object.fromEntries(
            Object.entries(data?.questionsByCandidate ?? {}).map(
              ([id, questions]) => [id, questions.length],
            ),
          )}
          failure={failure}
          status={!data ? '작성한 질문지를 불러오고 있어요.' : undefined}
          onEdit={
            !closed && data?.candidates.length
              ? () => startEditing()
              : undefined
          }
          isDetailOpen={isOpen || isEditing}
          missingQuestions={
            !!data?.candidates.some(
              ({ id }) => !data.questionsByCandidate[id]?.length,
            )
          }
          onOpen={onOpen}
        />
      )}
      {data?.candidates.length ? (
        <WrittenQuestionsOverlay
          isOpen={isOpen && !starting}
          candidates={data.candidates}
          questionsByCandidate={data.questionsByCandidate}
          remainingSeconds={remainingSeconds}
          onClose={onClose}
          topOffset={topOffset}
          background='aurora'
          onEdit={closed ? undefined : startEditing}
        />
      ) : (
        <DocumentOverlay
          isOpen={(isOpen || isEditing) && !starting}
          title='작성한 질문지'
          topOffset={topOffset}
          background='aurora'
          remainingSeconds={remainingSeconds}
          onClose={onClose}
        >
          {failure ?? (
            <p role='status'>
              {data
                ? '아직 질문을 작성할 면접자가 없어요.'
                : '작성한 질문지를 불러오고 있어요.'}
            </p>
          )}
        </DocumentOverlay>
      )}
      {isEditing && data?.candidates.length ? (
        <MemberQuestionEditor
          roomId={id}
          candidates={data.candidates}
          initialCandidateId={editingCandidateId}
          saved={data.questionsByCandidate}
          remainingSeconds={remainingSeconds}
          starting={starting}
          closesAt={closesAt}
          topOffset={topOffset}
          headerAction={headerAction}
          isReconnecting={isReconnecting}
          closed={closed}
          onClosed={() => setClosed(true)}
          onSaved={onSaved}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}
