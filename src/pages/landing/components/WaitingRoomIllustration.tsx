import { Avatar } from '@/components/common/Avatar';
import * as pageStyles from '../HomePage.css';
import * as styles from './WaitingRoomIllustration.css';

// 먼저 들어와 있는 세 사람. 네 번째 자리는 입장 모션으로 나타난다.
const seated = [
  { left: 53, imageUrl: '/images/signup/boyProfile.png' },
  { left: 121, imageUrl: '/images/kimDaeriProfile.png' },
  { left: 189, imageUrl: '/images/signup/girlProfile.png' },
];

export function WaitingRoomIllustration({ label }: { label: string }) {
  return (
    <div className={styles.frame} role='img' aria-label={label}>
      <div className={styles.scene} aria-hidden='true' inert>
        <p className={styles.roomStatus}>
          <span className={styles.liveDot} />
          대기실
          <span className={pageStyles.divider} />
          시작까지 02:14
        </p>
        <span className={styles.glow} />
        {seated.map(({ left, imageUrl }) => (
          <Avatar
            key={imageUrl}
            className={`${styles.seat} ${styles.seatShift}`}
            style={{ left }}
            imageUrl={imageUrl}
          />
        ))}
        <Avatar
          className={`${styles.seat} ${styles.enteringSeat}`}
          style={{ left: 257 }}
          imageUrl='/images/signup/boyProfile.png'
        />
        <p className={styles.waitingPill}>3/4 준비 완료</p>
        <p className={styles.readyPillDone}>4/4 준비 완료</p>
      </div>
    </div>
  );
}
