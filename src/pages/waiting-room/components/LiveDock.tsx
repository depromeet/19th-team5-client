import { type ReactNode, useId } from 'react';
import { MicButton } from '@/components/common/MicButton';
import { formatTime, toDurationString } from '@/utils/formatTime';
import * as styles from './LiveDock.css';

type LiveDockProps = {
  /** 면접이 끝날 때까지 남은 시간(초). null이면 시간을 보여주지 않는다. */
  remainingSeconds: number | null;
  isMicOn: boolean;
  /** 마이크 권한을 묻거나 음성을 연결하는 동안에는 누를 수 없다. */
  isMicBusy: boolean;
  onToggleMic: () => void;
  className?: string;
  action?: ReactNode;
  stream?: MediaStream | null;
};

/** 면접자 면접방 하단 독. 면접이 시작되면 남은 시간을, 늘 내 마이크 버튼을 둔다. */
export function LiveDock({
  remainingSeconds,
  isMicOn,
  isMicBusy,
  onToggleMic,
  action,
  stream,
  className,
}: LiveDockProps) {
  const labelId = useId();
  return (
    <div className={[styles.dock, className].filter(Boolean).join(' ')}>
      {remainingSeconds !== null && (
        <div className={styles.time} role='timer' aria-labelledby={labelId}>
          <span className={styles.dot} aria-hidden='true' />
          <span id={labelId} className={styles.label}>
            남은 시간
          </span>
          <time
            className={styles.clock}
            dateTime={toDurationString(remainingSeconds)}
          >
            {formatTime(remainingSeconds)}
          </time>
        </div>
      )}
      {action}
      <MicButton
        stream={stream}
        on={isMicOn}
        disabled={isMicBusy}
        onClick={onToggleMic}
      />
    </div>
  );
}
