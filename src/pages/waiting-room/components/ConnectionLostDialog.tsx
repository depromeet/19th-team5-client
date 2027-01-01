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

/** D-14. 연결이 복구되면 원래 화면을 드러낸다. 나가기는 로비로 바로 이어진다. */
export function ConnectionLostDialog({
  remaining,
  waiting,
  onLeave,
  onRetry,
}: ConnectionLostDialogProps) {
  return (
    <Dialog isOpen className={shared.dialog}>
      <Dialog.Header className={shared.title}>
        앗, 연결이 끊겼어요
      </Dialog.Header>
      <Dialog.Description className={shared.description}>
        {waiting
          ? '대기 중에는 출석이 유지돼요. 착석이 시작되면 5분 안에 다시 연결해 주세요.'
          : remaining === null
            ? '연결되면 이전 화면으로 다시 돌아가요.'
            : '5분동안 연결되지 않을 시 면접이 중도포기로 간주됩니다.'}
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
          면접 나가기
        </Button>
        <Button variant='dark' size='large' onClick={onRetry}>
          다시 연결하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
