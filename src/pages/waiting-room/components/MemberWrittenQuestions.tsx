import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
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

import { InterviewerQuestionPeek } from './InterviewerQuestionPeek';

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
    portfolios: person.portfolios,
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
          answerGuide: q.answerGuide ?? undefined,
        })),
      ]),
    ),
  };
}

/** 요약 카드를 펼친 면접관만 서류를 조회한다. 대기 단계가 끝나면 상세 화면도 함께 닫힌다. */
export function MemberWrittenQuestions({
  roomId,
  remainingSeconds,
  className,
  isOpen,
  onOpen,
  onClose,
}: {
  roomId: string;
  remainingSeconds?: number;
  className?: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const email = useAuthStore((session) => session.email);
  const id = Number(roomId);
  const sheet = useQuery(
    {
      queryKey: ['waiting-room', email, id, 'written-questions'],
      enabled: (expanded || isOpen) && !!email,
      queryFn: ({ signal }) => getWrittenQuestions(id, signal),
      retry: false,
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
  return (
    <>
      <InterviewerQuestionPeek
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
        onExpandedChange={setExpanded}
        onOpen={onOpen}
      />
      {data?.candidates.length ? (
        <WrittenQuestionsOverlay
          isOpen={isOpen}
          candidates={data.candidates}
          questionsByCandidate={data.questionsByCandidate}
          remainingSeconds={remainingSeconds}
          onClose={onClose}
        />
      ) : (
        <DocumentOverlay
          isOpen={isOpen}
          title='작성한 질문지'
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
    </>
  );
}
