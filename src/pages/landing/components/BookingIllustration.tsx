import { Button } from '@/components/common/Button';
import { color } from '@/styles/token';
import * as styles from './BookingIllustration.css';

export function BookingIllustration({ label }: { label: string }) {
  return (
    <div className={styles.frame} role='img' aria-label={label}>
      <div className={styles.scene} aria-hidden='true' inert>
        <div className={styles.card}>
          <p className={styles.time}>10:00</p>
          <div className={styles.room}>
            <p className={styles.roomName}>인성면접 A룸</p>
            <p className={styles.seats}>
              남은 자리
              <span className={styles.seatsLeft}>1</span>
              <span className={styles.seatsTotal}> / 2</span>
            </p>
          </div>
          <div className={styles.actions}>
            <Button className={styles.bookButton} size='large' display='block'>
              예약하기
            </Button>
            <Button
              className={styles.bookedButton}
              variant='secondary'
              size='large'
              display='block'
            >
              예약 상세보기
            </Button>
          </div>
        </div>
        <svg className={styles.cursor} viewBox='0 0 22 26' aria-hidden='true'>
          <path
            d='M1.5 1.5v20.2l5.4-5.2 3.6 7.9 3.4-1.5-3.6-7.8h7.6L1.5 1.5Z'
            fill='currentColor'
            stroke={color.neutral[0]}
            strokeWidth='1.5'
            strokeLinejoin='round'
          />
        </svg>
      </div>
    </div>
  );
}
