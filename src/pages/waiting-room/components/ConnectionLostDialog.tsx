import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Timer } from '@/components/common/Timer';
import { useCountdown } from '@/hooks/common/useCountdown';
import * as styles from './ConnectionLostDialog.css';

type ConnectionLostDialogProps = {
  /** 연결이 끊긴 뒤 다시 들어올 수 있는 시간(초) */
  rejoinSeconds?: number;
  onLeave: () => void;
  /** 팝업을 닫고 연결을 기다린다. */
  onConfirm: () => void;
};

/**
 * 대기실 연결이 끊겼을 때. 열릴 때마다 다시 들어올 수 있는 시간을 처음부터 센다.
 * 연결이 돌아오면 상위에서 닫는다.
 */
export function ConnectionLostDialog({
  rejoinSeconds,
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
        연결되면 이전 화면으로 다시 돌아가요.
      </Dialog.Description>
      {rejoinSeconds !== undefined && (
        <Dialog.Body>
          <div className={styles.rejoin}>
            <span>다시 들어올 수 있는 시간</span>
            <Timer tone='live' seconds={remainingSeconds} />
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
          대기실 나가기
        </Button>
        <Button variant='dark' size='large' display='block' onClick={onConfirm}>
          확인
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
