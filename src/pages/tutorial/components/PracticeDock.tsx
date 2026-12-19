import type { ReactNode } from 'react';
import { Pulse } from '@/components/common/Pulse';
import { LiveDock } from '@/pages/waiting-room/components/LiveDock';
import * as styles from '@/pages/waiting-room/components/LiveDock.css';
import type { TutorialMic } from '../useTutorialMic';
import * as dock from './PracticeDock.css';

export function PracticeDock({
  mic,
  question,
  action,
  disabled,
  preview = false,
  onToggle,
  onSpeakingChange,
  speaking,
}: {
  mic: TutorialMic;
  question: 1 | 2;
  action?: ReactNode;
  disabled?: boolean;
  preview?: boolean;
  onToggle?: () => void;
  speaking?: boolean;
  onSpeakingChange?: (speaking: boolean) => void;
}) {
  return (
    <LiveDock
      className={dock.root}
      remainingSeconds={null}
      isMicOn={preview || mic.on}
      isMicBusy={mic.busy || !!disabled}
      onToggleMic={onToggle ?? mic.toggle}
      stream={onSpeakingChange ? null : mic.stream}
      action={
        <>
          <div
            className={styles.time}
            data-question={action ? undefined : question}
          >
            <span className={styles.dot} />
            <span className={styles.label}>
              {action ? '남은 시간' : '연습 질문'}
            </span>
            <strong className={styles.clock}>
              {action ? '연습' : `${question} / 2`}
            </strong>
          </div>
          {action}
          {mic.on && onSpeakingChange && (
            <span className={dock.wave} data-speaking={speaking}>
              <Pulse
                key={mic.stream?.id}
                stream={mic.stream}
                onSpeakingChange={onSpeakingChange}
              />
            </span>
          )}
        </>
      }
    />
  );
}
