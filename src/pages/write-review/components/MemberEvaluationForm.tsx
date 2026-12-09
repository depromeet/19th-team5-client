import { useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { submitEvaluation } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { useNow } from '@/hooks/common/useNow';
import { getFeedbackCommentError } from '@/utils/feedbackComment';
import { emptyFeedback } from '@/utils/feedbackDraft';
import { FeedbackFields } from './FeedbackFields';

const options = (entries: string[][]) =>
  entries.map(([value, label]) => ({ value, label }));
const keywords = {
  strengths: options([
    ['QUESTION_UNDERSTANDING', '질문 이해'],
    ['LOGICAL_STRUCTURE', '논리적 구성'],
    ['SPECIFIC_EXAMPLE', '구체적 사례'],
    ['JOB_KNOWLEDGE', '직무 지식'],
    ['KEY_DELIVERY', '핵심 전달'],
    ['LISTENING_COMMUNICATION', '경청·소통'],
  ]),
  improvements: options([
    ['QUESTION_INTENT', '질문 의도 파악'],
    ['ANSWER_STRUCTURE', '답변 구조화'],
    ['EXAMPLE_SPECIFICITY', '사례 구체화'],
    ['JOB_KNOWLEDGE_GAP', '직무 지식 보강'],
    ['KEY_SUMMARY', '핵심 요약'],
    ['SPEAKING_PACE', '말하기 속도 조절'],
  ]),
};

export function MemberEvaluationForm({
  roomId,
  intervieweeId,
  deadline,
  refresh,
  onSubmitted,
}: {
  roomId: string;
  intervieweeId: number;
  deadline: string;
  refresh: () => Promise<boolean>;
  onSubmitted: (message: string) => void;
}) {
  const [draft, setDraft] = useState(emptyFeedback);
  const [busy, setBusy] = useState(false);
  const [needsCheck, setNeedsCheck] = useState(false);
  const [notice, setNotice] = useState('');
  const now = useNow();
  const end = Date.parse(deadline);
  const open = now >= end - 5 * 60_000 && now <= end;
  const commentError = /[\r\n]/.test(draft.comment)
    ? '한 줄로 입력해 주세요.'
    : getFeedbackCommentError(draft.comment);
  const valid =
    [draft.strengths, draft.improvements].every(
      (group) => group.length >= 1 && group.length <= 3,
    ) && !commentError;
  async function submit() {
    if (busy || !open || !valid || needsCheck) return;
    setBusy(true);
    try {
      const result = await submitEvaluation(roomId, {
        intervieweeId,
        goodKeywords: draft.strengths,
        improvementKeywords: draft.improvements,
        comment: draft.comment.trim() || null,
      });
      onSubmitted(
        result.ticketGranted
          ? '평가를 제출했어요. 면접권 1장을 받았어요.'
          : '평가를 제출했어요.',
      );
    } catch (error) {
      const { code, status } = getApiErrorInfo(error);
      if (code === 'ALREADY_EVALUATED') onSubmitted('이미 제출한 평가예요.');
      else if (code === 'EVALUATION_CLOSED')
        setNotice('평가 제출 가능 시간이 아니에요.');
      else if (status === 400)
        setNotice('키워드와 한 줄 평을 다시 확인해 주세요.');
      else {
        setNotice('제출 현황을 확인한 뒤 다시 시도해 주세요.');
        setNeedsCheck(true);
        if (await refresh()) setNeedsCheck(false);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <FeedbackFields
        feedback={draft}
        keywords={keywords}
        disabled={!open || busy}
        commentError={commentError}
        invalidGroups={{ strengths: false, improvements: false }}
        maxPerGroup={3}
        onChange={setDraft}
      />
      {!open && <p>평가 제출 가능 시간이 아니에요.</p>}
      {notice && <p role='status'>{notice}</p>}
      {needsCheck && (
        <Button
          disabled={busy}
          onClick={async () => {
            if (await refresh()) setNeedsCheck(false);
          }}
        >
          제출 현황 확인
        </Button>
      )}
      <Button
        disabled={!open || !valid || busy || needsCheck}
        onClick={() => void submit()}
      >
        제출하기
      </Button>
    </>
  );
}
