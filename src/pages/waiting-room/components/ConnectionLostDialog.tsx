import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Timer } from '@/components/common/Timer';
import { useCountdown } from '@/hooks/common/useCountdown';
import * as styles from './ConnectionLostDialog.css';

type ConnectionLostDialogProps = {
  /** 연결이 끊긴 뒤 다시 들어올 수 있는 시간(초) */
  rejoinSeconds?: number;
  inInterview?: boolean;
  onLeave: () => void;
  /** 면접 중이면 즉시 재시도하고 대기실에서는 안내만 닫는다. */
  onConfirm: () => void;
};

/**
 * 방 연결이 끊겼을 때. 열릴 때마다 다시 들어올 수 있는 시간을 처음부터 센다.
 * 연결이 돌아오면 상위에서 닫는다.
 */
export function ConnectionLostDialog({
  rejoinSeconds,
  inInterview = false,
  onLeave,
  onConfirm,
}: ConnectionLostDialogProps) {
  const [openedAt] = useState(Date.now);
  const remainingSeconds = useCountdown(
    rejoinSeconds ?? 0,
    openedAt,
    rejoinSeconds !== undefined,
  );

  return (
    <Dialog isOpen className={styles.dialog}>
      <Dialog.Header className={styles.centeredText}>
        앗, 연결이 끊겼어요
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {inInterview && rejoinSeconds !== undefined
          ? '5분동안 연결되지 않을 시 면접이 종료된거로 간주됩니다.'
          : '연결되면 이전 화면으로 다시 돌아가요.'}
      </Dialog.Description>
      {rejoinSeconds !== undefined && (
        <Dialog.Body>
          <div className={styles.rejoin}>
            <span>다시 들어올 수 있는 시간</span>
            <Timer
              tone='live'
              className={styles.timer}
              seconds={remainingSeconds}
            />
          </div>
        </Dialog.Body>
      )}
      <Dialog.Footer>
        <Button
          variant='secondary'
          size='large'
          className={styles.leaveButton}
          onClick={onLeave}
        >
          {inInterview ? '면접 나가기' : '대기실 나가기'}
        </Button>
        <Button variant='dark' size='large' display='block' onClick={onConfirm}>
          {inInterview ? '다시 연결하기' : '확인'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
