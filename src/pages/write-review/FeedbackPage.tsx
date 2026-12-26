import { useSearchParams } from 'react-router';
import { MemberEvaluations } from '@/components/review/MemberReview';
import { ReviewLayout } from '@/components/review/ReviewLayout';
import * as styles from '@/components/review/ReviewLayout.css';

export function FeedbackPage() {
  const [params] = useSearchParams();
  return (
    <ReviewLayout>
      <main className={styles.layout}>
        <MemberEvaluations id={params.get('roomId') ?? ''} />
      </main>
    </ReviewLayout>
  );
}
