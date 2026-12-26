import {
  IconTimerFill,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useId } from 'react';
import { Button } from '@/components/common/Button';
import { FloatingCard } from '@/components/common/FloatingCard';
import * as cardStyles from '@/components/common/FloatingCard.css';
import * as styles from './UpcomingInterviewCard.css';

type EmptyInterviewCardProps = {
  onClose: () => void;
  onBook: () => void;
};

export function EmptyInterviewCard({
  onClose,
  onBook,
}: EmptyInterviewCardProps) {
  const titleId = useId();

  return (
    <FloatingCard className={styles.upcomingCard} aria-labelledby={titleId}>
      <div className={styles.upcomingContent}>
        <div className={styles.upcomingHeader}>
          <span className={styles.upcomingIcon}>
            <IconTimerFill size={20} aria-hidden='true' />
          </span>
          <p className={cardStyles.label}>예약된 면접</p>
          <Button
            variant='ghost'
            className={cardStyles.closeButton}
            aria-label='예약된 면접 카드 닫기'
            onClick={onClose}
          >
            <IconXmarkLine size={16} aria-hidden='true' />
          </Button>
        </div>
        <h2 id={titleId} className={cardStyles.title}>
          예약된 면접이 없습니다
        </h2>
        <p className={cardStyles.description}>
          원하는 시간대의 면접을 예약해 보세요.
        </p>
      </div>
      <FloatingCard.Footer>
        <Button onClick={onBook}>면접방 예약하기</Button>
      </FloatingCard.Footer>
    </FloatingCard>
  );
}
