import { Timer } from '@/components/common/Timer';
import * as styles from './SheetCountdown.css';

export function SheetCountdown({
  label,
  seconds,
}: {
  label: string;
  seconds: number;
}) {
  return (
    <div className={styles.badge}>
      {label}
      <Timer className={styles.timer} tone='dark' seconds={seconds} />
    </div>
  );
}
