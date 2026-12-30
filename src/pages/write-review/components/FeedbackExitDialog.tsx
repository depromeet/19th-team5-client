import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/components/review/ReviewLayout.css';

/**
 * 평가표를 다 내지 않고 나갈 때의 확인과, 마감 시각(면접 당일 자정)이 지났을 때의 안내.
 * 마감까지 내지 않은 평가표는 자동으로 제출되지 않고 사라진다(EVL-01).
 */
export function FeedbackExitDialog({
  expired,
  onContinue,
  onLeave,
}: {
  expired: boolean;
  onContinue: () => void;
  onLeave: () => void;
}) {
  return (
    <Dialog
      className={styles.dialog}
      isOpen
      onCancel={() => {
        if (!expired) onContinue();
      }}
    >
      {expired ? (
        <>
          <Dialog.Header>피드백 작성 시간이 종료됐어요.</Dialog.Header>
          <Dialog.Description>
            피드백은 면접 당일 자정까지 남길 수 있어요. 아쉽지만 이번 면접의
            피드백은 더 이상 제출할 수 없어요.
          </Dialog.Description>
          <Dialog.Footer>
            <Button
              variant='dark'
              size='large'
              display='block'
              onClick={onLeave}
            >
              로비로 돌아가기
            </Button>
          </Dialog.Footer>
        </>
      ) : (
        <>
          <Dialog.Header>피드백을 나중에 남길까요?</Dialog.Header>
          <Dialog.Description>
            오늘 자정이 지나면 피드백을 남길 수 없고 면접권도 받지 못해요. 그
            전까지는 이 브라우저에서 마이페이지의 면접 기록을 열어 이어서 작성할
            수 있어요.
          </Dialog.Description>
          <Dialog.Footer className={styles.dialogActions}>
            <Button
              variant='secondary'
              size='large'
              display='block'
              onClick={onContinue}
            >
              계속 작성하기
            </Button>
            <Button
              variant='dark'
              size='large'
              display='block'
              onClick={onLeave}
            >
              로비로 가기
            </Button>
          </Dialog.Footer>
        </>
      )}
    </Dialog>
  );
}
