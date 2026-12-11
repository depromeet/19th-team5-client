import { IconILowercaseSerifCircleLine } from '@karrotmarket/react-monochrome-icon';
import { Timer } from '@/components/common/Timer';
import { visuallyHidden } from '@/styles/a11y.css';
import * as styles from './RoomStatus.css';

type RoomStatusProps = {
  title: string;
  remainingSeconds: number;
  className?: string;
};

/** 대기 안내와 남은 시간. 방 이름은 툴팁과 보조기기용 텍스트로 유지한다. */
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
      <span className={visuallyHidden}>{title}</span>
      <span className={styles.statusTitle}>
        <IconILowercaseSerifCircleLine
          className={styles.infoIcon}
          size={20}
          aria-hidden='true'
        />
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
