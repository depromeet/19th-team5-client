import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { dot, timer } from '@/components/common/Timer.css';
import { formatTime, toDurationString } from '@/utils/formatTime';
import * as styles from './ConnectionLostDialog.css';
import * as shared from './RoomDialog.css';

import {
  CountdownArt,
  RoomDialogLabel,
  RoomDialogPanel,
} from './RoomDialogArt';

type ConnectionLostDialogProps = {
  remaining: number | null;
  onLeave: () => void;
  onRetry: () => void;
};

/** D-14. 연결이 복구되면 원래 화면을 드러낸다. 나가기는 로비로 바로 이어진다. */
export function ConnectionLostDialog({
  remaining,
  onLeave,
  onRetry,
}: ConnectionLostDialogProps) {
  const clock =
    remaining === null ? null : formatTime(remaining).replace(/^0/, '');
  return (
    <Dialog
      isOpen
      className={
        remaining === null
          ? shared.dialog
          : `${shared.dialog} ${shared.designed}`
      }
    >
      <Dialog.Header className={shared.title}>
        <RoomDialogLabel name='lost-title'>앗, 연결이 끊겼어요</RoomDialogLabel>
      </Dialog.Header>
      <Dialog.Description className={shared.description}>
        {remaining === null ? (
          '연결되면 이전 화면으로 다시 돌아가요.'
        ) : (
          <RoomDialogLabel name='lost-description'>
            5분동안 연결되지 않을 시 면접이 중도포기로 간주됩니다.
          </RoomDialogLabel>
        )}
      </Dialog.Description>
      {remaining !== null && clock !== null && (
        <Dialog.Body className={styles.row}>
          <div className={shared.text}>
            <div className={styles.rejoin}>
              <span>다시 들어올 수 있는 시간</span>
              <div
                className={`${timer({ tone: 'live' })} ${styles.clock}`}
                role='timer'
              >
                <span className={dot} aria-hidden />
                <time dateTime={toDurationString(remaining)}>{clock}</time>
              </div>
            </div>
          </div>
          <CountdownArt clock={clock} />
        </Dialog.Body>
      )}
      <Dialog.Footer className={styles.actions}>
        <Button variant='secondary' size='large' onClick={onLeave}>
          <RoomDialogLabel name='lost-exit'>면접 나가기</RoomDialogLabel>
        </Button>
        <Button variant='dark' size='large' onClick={onRetry}>
          <RoomDialogLabel name='lost-retry'>다시 연결하기</RoomDialogLabel>
        </Button>
      </Dialog.Footer>
      {remaining !== null && <RoomDialogPanel kind='lost' />}
    </Dialog>
  );
}
