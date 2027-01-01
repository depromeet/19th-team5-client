import { Avatar } from '@/components/common/Avatar';
import * as pageStyles from '../HomePage.css';
import * as styles from './WaitingRoomIllustration.css';

// 먼저 들어와 있는 세 사람. 네 번째 자리는 입장 모션으로 나타난다.
const seated = [
  { left: 53, portrait: styles.portrait.boy },
  { left: 121, portrait: styles.portrait.interviewer },
  { left: 189, portrait: styles.portrait.girl },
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
        {seated.map(({ left, portrait }) => (
          <Avatar
            key={left}
            className={`${styles.seat} ${styles.seatShift} ${portrait}`}
            style={{ left }}
          />
        ))}
        <Avatar
          className={`${styles.seat} ${styles.enteringSeat} ${styles.portrait.boy}`}
          style={{ left: 257 }}
        />
        <p className={styles.waitingPill}>3/4 준비 완료</p>
        <p className={styles.readyPillDone}>4/4 준비 완료</p>
      </div>
    </div>
  );
}
