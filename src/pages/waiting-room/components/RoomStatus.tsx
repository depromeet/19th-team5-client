import { Timer } from '@/components/common/Timer';
import * as styles from './RoomStatus.css';

type RoomStatusProps = {
  title: string;
  remainingSeconds: number;
  className?: string;
};

/** 대기 안내와 면접 시작까지 남은 시간을 보여준다. 방 이름은 툴팁으로 유지한다. */
export function RoomStatus({
  title,
  remainingSeconds,
  className,
}: RoomStatusProps) {
  return (
    <div
      className={[styles.status, className].filter(Boolean).join(' ')}
      title={title}
    >
      <span className={styles.statusTitle}>
        <span className={styles.infoIcon} aria-hidden='true'>
          i
        </span>
        잠시 면접 대기 중입니다
      </span>
      <Timer
        className={styles.timer}
        tone='dark'
        label='면접 시작까지'
        seconds={remainingSeconds}
      />
    </div>
  );
}
