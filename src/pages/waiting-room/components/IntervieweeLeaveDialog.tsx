import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/pages/interview-room/components/LeaveInterviewDialog.css';
import * as shared from './RoomDialog.css';

import { RoomDialogLabel, RoomDialogPanel } from './RoomDialogArt';

type IntervieweeLeaveDialogProps = {
  isOpen: boolean;
  /** 자유방은 경고·면접권이 없고 면접이 끝날 때까지 다시 들어올 수 있어 안내를 바꾼다. */
  isOnDemandRoom?: boolean;
  onContinue: () => void;
  onLeave: () => void;
};

/** 면접자가 면접 도중 나가기 아이콘을 누르면 정말 나갈지 묻는다. 나가기를 고르면 상위에서 로비로 보낸다. */
export function IntervieweeLeaveDialog({
  isOpen,
  isOnDemandRoom = false,
  onContinue,
  onLeave,
}: IntervieweeLeaveDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      className={
        isOnDemandRoom
          ? shared.leaveDialog
          : `${shared.leaveDialog} ${shared.designed}`
      }
    >
      <Dialog.Header className={shared.title}>
        <RoomDialogLabel name='leave-title'>면접을 나갈까요?</RoomDialogLabel>
      </Dialog.Header>
      <Dialog.Description className={shared.description}>
        {isOnDemandRoom ? (
          '지금 나가도 면접이 끝나기 전까지 다시 들어올 수 있어요.'
        ) : (
          <RoomDialogLabel name='leave-description'>
            지금 나가면 이번 면접은 모두 취소돼요.
            <br />쓴 면접권은 돌아오지 않고 경고가 1회 쌓여요.
          </RoomDialogLabel>
        )}
      </Dialog.Description>
      <Dialog.Footer className={styles.actions}>
        <Button variant='secondary' size='large' onClick={onContinue}>
          <RoomDialogLabel name='leave-continue'>계속하기</RoomDialogLabel>
        </Button>
        <Button variant='danger' size='large' onClick={onLeave}>
          <RoomDialogLabel name='leave-exit'>나가기</RoomDialogLabel>
        </Button>
      </Dialog.Footer>
      {!isOnDemandRoom && <RoomDialogPanel kind='leave' />}
    </Dialog>
  );
}
