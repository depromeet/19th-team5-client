import { useLoaderData, useSearchParams } from 'react-router';
import { localReview } from '@/apis/reviewApi';
import { MemberEvaluations } from '@/components/review/MemberReview';
import { ReviewLayout } from '@/components/review/ReviewLayout';
import * as styles from '@/components/review/ReviewLayout.css';
import { loadWriteReview } from '@/mocks/review/writeReviewSession';
import { FeedbackEditor } from './components/FeedbackEditor';

export const loader = () => (localReview ? loadWriteReview() : null);

export function FeedbackPage() {
  const sheet = useLoaderData<typeof loader>();
  const [params] = useSearchParams();
  if (!sheet)
    return (
      <ReviewLayout>
        <main className={styles.layout}>
          <MemberEvaluations id={params.get('roomId') ?? ''} />
        </main>
      </ReviewLayout>
    );
  return (
    <ReviewLayout>
      {sheet.candidates.length === 0 ? (
        <main className={styles.layout}>
          <p>평가할 면접자가 없어요.</p>
        </main>
      ) : (
        <FeedbackEditor sheet={sheet} />
      )}
    </ReviewLayout>
  );
}
