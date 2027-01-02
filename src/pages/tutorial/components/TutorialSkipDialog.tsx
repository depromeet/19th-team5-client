import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from './TutorialHub.css';

/** 허브와 진행 바에서 함께 쓰는 튜토리얼 전체 건너뛰기 확인 창. */
export function TutorialSkipDialog({
  isOpen,
  onContinue,
  onSkip,
}: {
  isOpen: boolean;
  onContinue: () => void;
  onSkip: () => void;
}) {
  return (
    <Dialog
      isOpen={isOpen}
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onContinue}
    >
      <Dialog.Header>튜토리얼을 모두 건너뛸까요?</Dialog.Header>
      <Dialog.Description className={styles.description}>
        튜토리얼은 로비 면접 연습방에서 언제든 다시 할 수 있어요.
      </Dialog.Description>
      <Dialog.Footer>
        <Button
          display='block'
          size='large'
          variant='secondary'
          onClick={onContinue}
        >
          튜토리얼 계속 진행하기
        </Button>
        <Button display='block' size='large' variant='dark' onClick={onSkip}>
          건너뛰기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
