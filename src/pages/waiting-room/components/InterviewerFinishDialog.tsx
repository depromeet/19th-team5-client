import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/pages/interview-room/components/LeaveInterviewDialog.css';

type InterviewerFinishDialogProps = {
  isOpen: boolean;
  /** 면접이 시작되고 15분이 지나지 않았는지. 시안의 「15분 전」 안내를 띄운다. */
  isEarly: boolean;
  onContinue: () => void;
  onFinish: () => void;
};

/** 면접관이 면접 도중 나가기 아이콘을 누르면 면접을 끝낼지 묻는다. 종료하면 모든 참가자의 면접이 끝난다. */
export function InterviewerFinishDialog({
  isOpen,
  isEarly,
  onContinue,
  onFinish,
}: InterviewerFinishDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      closedby='closerequest'
      onCancel={(event) => {
        // Esc는 계속하기와 같게 다룬다. 닫힘은 isOpen으로만 정한다.
        event.preventDefault();
        onContinue();
      }}
    >
      <Dialog.Header className={styles.centeredText}>
        {isEarly ? '면접 시작 후 15분이 지나지 않았어요' : '면접을 종료할까요?'}
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {isEarly ? (
          <>
            지금 종료하면 면접 취소로 처리돼요.
            <br />
            면접권은 돌아오지 않고 경고가 1회 쌓여요.
          </>
        ) : (
          '모든 참가자의 면접이 끝나고 피드백을 작성합니다.'
        )}
      </Dialog.Description>
      <Dialog.Footer className={styles.actions}>
        <Button variant='secondary' size='large' onClick={onContinue}>
          {isEarly ? '계속 진행하기' : '아니오'}
        </Button>
        <Button
          variant={isEarly ? 'danger' : 'dark'}
          size='large'
          // 서버 #241에서 취소와 정상 종료를 구분하기 전에는 15분 미만에 완료 요청을 보내지 않는다.
          aria-disabled={isEarly}
          className={styles.earlyFinish}
          aria-description={
            isEarly ? '면접 시작 15분 후에 종료할 수 있어요.' : undefined
          }
          onClick={isEarly ? undefined : onFinish}
        >
          {isEarly ? '종료하기' : '예'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
