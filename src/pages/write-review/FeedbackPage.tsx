import { useLoaderData, useSearchParams } from 'react-router';
import { localReview } from '@/apis/reviewApi';
import { ReviewLayout } from '@/components/review/ReviewLayout';
import * as styles from '@/components/review/ReviewLayout.css';
import {
  loadWriteReview,
  writeReviewApi,
} from '@/mocks/review/writeReviewSession';
import { FeedbackEditor } from './components/FeedbackEditor';
import { useMemberFeedback } from './hooks/useMemberFeedback';

export const loader = () => (localReview ? loadWriteReview() : null);

export function FeedbackPage() {
  const sheet = useLoaderData<typeof loader>();
  return (
    <ReviewLayout>
      {sheet ? (
        <FeedbackContent sheet={sheet} api={writeReviewApi} />
      ) : (
        <MemberFeedbackPage />
      )}
    </ReviewLayout>
  );
}

function MemberFeedbackPage() {
  const [params] = useSearchParams();
  const roomId = params.get('roomId') ?? '';
  const { sheet, api, notice, email } = useMemberFeedback(roomId);
  if (notice || !sheet)
    return (
      <main className={styles.layout}>
        <section>{notice}</section>
      </main>
    );
  // 계정이나 면접방이 바뀌면 새 평가표로 시작한다.
  return <FeedbackContent key={`${email}:${roomId}`} sheet={sheet} api={api} />;
}

function FeedbackContent({ sheet, api }: Parameters<typeof FeedbackEditor>[0]) {
  if (sheet.interviewees.length === 0)
    return (
      <main className={styles.layout}>
        <p>평가할 면접자가 없어요.</p>
      </main>
    );
  return <FeedbackEditor sheet={sheet} api={api} />;
}
