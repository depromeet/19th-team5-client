import { MicButton } from '@/components/common/MicButton';
import * as styles from './MicDock.css';

type MicDockProps = {
  isMicOn: boolean;
  voiceStream?: MediaStream | null;
  onToggleMic: () => void;
  className?: string;
};

/** 대기실 하단 가운데 독. 내 마이크를 켜고 끈다. */
export function MicDock({
  isMicOn,
  voiceStream,
  onToggleMic,
  className,
}: MicDockProps) {
  return (
    <div className={[styles.dock, className].filter(Boolean).join(' ')}>
      <span className={styles.micStatus} aria-live='polite'>
        <span className={styles.micDot} data-on={isMicOn} aria-hidden='true' />
        {isMicOn ? '마이크 켜짐' : '마이크 꺼짐'}
      </span>
      <MicButton on={isMicOn} stream={voiceStream} onClick={onToggleMic} />
    </div>
  );
}
