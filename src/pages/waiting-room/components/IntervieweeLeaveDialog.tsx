import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/pages/interview-room/components/LeaveInterviewDialog.css';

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
      onCancel={(event) => {
        // Esc는 계속하기와 같게 다룬다. 닫힘은 isOpen으로만 정한다.
        event.preventDefault();
        onContinue();
      }}
    >
      <Dialog.Header className={styles.centeredText}>
        면접을 나갈까요?
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {isOnDemandRoom ? (
          '지금 나가도 면접이 끝나기 전까지 다시 들어올 수 있어요.'
        ) : (
          <>
            지금 나가면 이번 면접은 모두 취소돼요.
            <br />쓴 면접권은 돌아오지 않고 경고가 1회 쌓여요.
          </>
        )}
      </Dialog.Description>
      <Dialog.Footer className={styles.actions}>
        <Button variant='secondary' size='large' onClick={onContinue}>
          계속하기
        </Button>
        <Button variant='danger' size='large' onClick={onLeave}>
          나가기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
