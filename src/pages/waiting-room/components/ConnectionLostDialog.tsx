import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { dot, timer } from '@/components/common/Timer.css';
import { formatTime, toDurationString } from '@/utils/formatTime';
import * as styles from './ConnectionLostDialog.css';
import * as shared from './RoomDialog.css';

type ConnectionLostDialogProps = {
  remaining: number | null;
  waiting: boolean;
  onLeave: () => void;
  onRetry: () => void;
};

/** 연결이 복구되면 원래 화면을 드러낸다. 대기 중 '면접 취소'도 로비로만 이동한다. */
export function ConnectionLostDialog({
  remaining,
  waiting,
  onLeave,
  onRetry,
}: ConnectionLostDialogProps) {
  return (
    <Dialog isOpen className={waiting ? styles.waitingDialog : shared.dialog}>
      <Dialog.Header
        className={shared.title}
        tabIndex={waiting ? -1 : undefined}
      >
        앗, 연결이 끊겼어요
      </Dialog.Header>
      <Dialog.Description className={shared.description}>
        {waiting ? (
          <>
            연결이 끊겼어도 아직 괜찮아요!
            <br />
            면접이 시작되기 전까지 다시 연결되면 정상적으로 참여할 수 있어요.
          </>
        ) : remaining === null ? (
          '연결되면 이전 화면으로 다시 돌아가요.'
        ) : (
          '5분동안 연결되지 않을 시 면접이 중도포기로 간주됩니다.'
        )}
      </Dialog.Description>
      {remaining !== null && (
        <Dialog.Body>
          <div className={styles.rejoin}>
            <span>다시 들어올 수 있는 시간</span>
            <div
              className={`${timer({ tone: 'live' })} ${styles.clock}`}
              role='timer'
            >
              <span className={dot} aria-hidden />
              <time dateTime={toDurationString(remaining)}>
                {formatTime(remaining).replace(/^0/, '')}
              </time>
            </div>
          </div>
        </Dialog.Body>
      )}
      <Dialog.Footer className={styles.actions}>
        <Button variant='secondary' size='large' onClick={onLeave}>
          {waiting ? '면접 취소' : '면접 나가기'}
        </Button>
        <Button variant='dark' size='large' onClick={onRetry}>
          다시 연결하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
