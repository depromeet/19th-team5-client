import { useSearchParams } from 'react-router';
import { MemberResult } from '@/components/review/MemberReview';
import { ReviewLayout } from '@/components/review/ReviewLayout';
import * as styles from '@/components/review/ReviewLayout.css';

export function ReceivedReviewPage() {
  const [params] = useSearchParams();
  return (
    <ReviewLayout>
      <main className={styles.layout}>
        <MemberResult id={params.get('reservationId') ?? ''} />
      </main>
    </ReviewLayout>
  );
}
