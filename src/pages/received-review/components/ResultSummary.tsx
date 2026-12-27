import { Link } from 'react-router';
import { button } from '@/components/common/Button.css';
import * as styles from '@/components/review/ReviewLayout.css';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import * as resultStyles from '../ReceivedReviewPage.css';

export function ResultSummary({ scheduleLabel }: { scheduleLabel: string }) {
  return (
    <aside className={styles.side}>
      <section className={styles.card}>
        <img
          className={resultStyles.envelope}
          src='/images/interviewResultEnvelope.svg'
          alt=''
        />
        <div className={resultStyles.sectionHeading}>
          <h2 className={resultStyles.cardTitle}>결과 봉투가 도착했어요</h2>
          <p className={styles.note}>{scheduleLabel}</p>
        </div>
      </section>
      <section className={resultStyles.nextCard}>
        <h2 className={resultStyles.cardTitle}>면접관 자리에도 앉아볼까요?</h2>
        <Link
          className={button({
            variant: 'outline',
            size: 'large',
            display: 'block',
          })}
          to={interviewPaths.lobbyHome}
        >
          로비로 돌아가기
        </Link>
        <Link
          className={button({ size: 'large', display: 'block' })}
          to={reservationPaths.rooms}
        >
          다른 면접 예약
        </Link>
      </section>
    </aside>
  );
}
