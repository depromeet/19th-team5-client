import type { ReactNode } from 'react';
import { Pulse } from '@/components/common/Pulse';
import { LiveDock } from '@/pages/waiting-room/components/LiveDock';
import * as styles from '@/pages/waiting-room/components/LiveDock.css';
import type { TutorialMic } from '../useTutorialMic';
import { microphone } from './ActionPulse.css';
import { compact } from './PracticeDock.css';

export function PracticeDock({
  mic,
  question,
  recipient,
  action,
  disabled,
  onToggle,
  guideMic,
  onSpeakingChange,
}: {
  mic: TutorialMic;
  question: 1 | 2;
  recipient?: string;
  action?: ReactNode;
  disabled?: boolean;
  guideMic?: boolean;
  onToggle?: () => void;
  onSpeakingChange?: (speaking: boolean) => void;
}) {
  // 답변 중에는 발화 감지와 파형을 한 Pulse에서 처리한다.
  const listening = mic.on && !!onSpeakingChange;
  return (
    <LiveDock
      className={
        guideMic && !mic.busy && !mic.on ? `${compact} ${microphone}` : compact
      }
      remainingSeconds={null}
      isMicOn={mic.on}
      isMicBusy={mic.busy || !!disabled}
      onToggleMic={onToggle ?? mic.toggle}
      stream={listening ? null : mic.stream}
      action={
        <>
          <div className={styles.time}>
            {listening ? (
              <Pulse stream={mic.stream} onSpeakingChange={onSpeakingChange} />
            ) : (
              <span className={styles.dot} />
            )}
            <span className={styles.label}>
              {recipient ? `${recipient}에게` : '연습 질문'}
            </span>
            <strong className={styles.clock}>{question} / 2</strong>
            {mic.stream && !mic.on && (
              <span className={styles.label}>음소거</span>
            )}
          </div>
          {action}
        </>
      }
    />
  );
}
