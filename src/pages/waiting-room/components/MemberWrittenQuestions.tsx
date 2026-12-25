import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  type CandidateDocument,
  getCandidates,
  getQuestions,
} from '@/apis/preparationApi';
import { Button } from '@/components/common/Button';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { queryClient } from '@/queries/queryClient';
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
  closesAt: number;
  topOffset: number;
  headerAction: ReactNode;
  isReconnecting: boolean;
}) {
  const [editingCandidateId, setEditingCandidateId] = useState<string>();
  function startEditing(candidateId?: string) {
    setEditingCandidateId(candidateId);
    onEdit();
  }
  const email = useAuthStore((session) => session.email);
  const id = Number(roomId);
  const sheet = useQuery(
    {
      queryKey: ['waiting-room', email, id, 'written-questions'],
      enabled: isReady && !!email,
      queryFn: ({ signal }) => getWrittenQuestions(id, signal),
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    queryClient,
  );
  const { code } = getApiErrorInfo(sheet.error);
  const errorMessage =
    code === 'DOCUMENTS_NOT_OPEN'
      ? '서류 열람 시간이 아니에요.'
      : code === 'FORBIDDEN'
        ? '서류를 열람할 권한이 없어요.'
        : '작성한 질문지를 불러오지 못했어요.';
  const data = sheet.isSuccess ? sheet.data : undefined;
  const key = ['waiting-room', email, id, 'written-questions'];
  function onSaved(candidateId: string, rows: QuestionDraft[]) {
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
          status={
            sheet.isError
              ? errorMessage
              : !data
                ? '작성한 질문지를 불러오고 있어요.'
                : undefined
          }
          onEdit={data?.candidates.length ? () => startEditing() : undefined}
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
          onEdit={startEditing}
        />
      ) : (
        <DocumentOverlay
          isOpen={isOpen && !starting}
          title='작성한 질문지'
          topOffset={topOffset}
          background='aurora'
          remainingSeconds={remainingSeconds}
          onClose={onClose}
        >
          {sheet.isError ? (
            <div role='alert'>
              <p>{errorMessage}</p>
              <Button onClick={() => void sheet.refetch()}>다시 조회</Button>
            </div>
          ) : (
            <p role='status'>
              {data
                ? '아직 대기실에서 확인할 면접자 서류가 없어요.'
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
          onSaved={onSaved}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}
