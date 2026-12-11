import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  type CandidateDocument,
  getCandidates,
  getQuestions,
  type PreparationQuestion,
  putQuestions,
} from '@/apis/preparationApi';
import { Button } from '@/components/common/Button';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { Candidate } from '@/types/question-sheet/candidate';
import type { QuestionDraft } from '@/types/question-sheet/questionDraft';
import { maxQuestions } from '@/utils/question-sheet/questionDraft';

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
    portfolios: person.portfolios,
  };
}

function toQuestions(id: number, items: PreparationQuestion[]) {
  return items.map((q, order) => ({
    id: `${id}-${order}`,
    text: q.question,
    intent: q.intent,
    answerGuide: q.answerGuide ?? undefined,
  }));
}

async function getWrittenQuestions(roomId: number, signal: AbortSignal) {
  const people = await getCandidates(roomId, signal);
  const questions = await Promise.all(
    people.map((person) => getQuestions(roomId, person.intervieweeId, signal)),
  );
  return {
    candidates: people.map(toCandidate),
    questionsByCandidate: Object.fromEntries(
      people.map((person, index) => [
        String(person.intervieweeId),
        toQuestions(person.intervieweeId, questions[index]),
      ]),
    ),
  };
}

/**
 * 대기 중에는 저장된 질문을 읽고, 면접자마다 한도까지 질문을 더 작성할 수 있다.
 * 버튼을 눌렀을 때만 불러오고, 대기 단계가 끝나 이 컴포넌트가 사라지면 함께 닫힌다.
 */
export function MemberWrittenQuestions({
  roomId,
  remainingSeconds,
}: {
  roomId: string;
  /** 면접 시작까지 남은 초. 시연방처럼 시작 시각이 없으면 비워 둔다. */
  remainingSeconds?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const email = useAuthStore((session) => session.email);
  const id = Number(roomId);
  const queryKey = ['waiting-room', email, id, 'written-questions'];
  const sheet = useQuery(
    {
      queryKey,
      enabled: isOpen && !!email,
      queryFn: ({ signal }) => getWrittenQuestions(id, signal),
      retry: false,
    },
    queryClient,
  );
  const { code } = getApiErrorInfo(sheet.error);
  async function appendQuestion(candidateId: string, draft: QuestionDraft) {
    const personId = Number(candidateId);
    // 기존 저장 API는 목록 단위이므로, 다른 화면에서 먼저 저장한 질문을 덮어쓰지 않는다.
    const current = await getQuestions(id, personId);
    const atLimit = current.length >= maxQuestions;
    const items = atLimit
      ? current
      : await putQuestions(id, personId, [
          ...current,
          {
            question: draft.text,
            intent: draft.intent,
            answerGuide: draft.answerGuide || null,
          },
        ]);
    if (!items.length) throw new Error('저장된 질문이 없어요.');
    queryClient.setQueryData<Awaited<ReturnType<typeof getWrittenQuestions>>>(
      queryKey,
      (data) =>
        data && {
          ...data,
          questionsByCandidate: {
            ...data.questionsByCandidate,
            [candidateId]: toQuestions(personId, items),
          },
        },
    );
    void queryClient.invalidateQueries({
      queryKey: ['preparation', email, id, personId, 'questions'],
    });
    if (atLimit) throw new Error('질문 개수 초과');
  }
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>작성한 질문지 보기</Button>
      {isOpen && sheet.isPending && <p>작성한 질문지를 불러오고 있어요.</p>}
      {isOpen && sheet.isError && (
        <div role='alert'>
          {code === 'DOCUMENTS_NOT_OPEN'
            ? '서류 열람 시간이 아니에요.'
            : code === 'FORBIDDEN'
              ? '서류를 열람할 권한이 없어요.'
              : '작성한 질문지를 불러오지 못했어요.'}{' '}
          <Button onClick={() => void sheet.refetch()}>다시 조회</Button>
          <Button onClick={() => setIsOpen(false)}>닫기</Button>
        </div>
      )}
      {sheet.data && (
        <WrittenQuestionsOverlay
          isOpen={isOpen}
          candidates={sheet.data.candidates}
          questionsByCandidate={sheet.data.questionsByCandidate}
          onAddQuestion={appendQuestion}
          remainingSeconds={remainingSeconds}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
