import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorDialog } from '@/components/common/ErrorDialog';
import * as styles from './ResumeConfirmationDialog.css';

type ResumeConfirmationDialogProps = {
  isOpen: boolean;
  register?: boolean;
  pending: boolean;
  failed: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function ResumeConfirmationDialog({
  isOpen,
  register = false,
  pending,
  failed,
  onClose,
  onConfirm,
}: ResumeConfirmationDialogProps) {
  if (isOpen && failed)
    return (
      <ErrorDialog
        title='출입증을 발급하지 못했어요'
        pending={pending}
        onClose={onClose}
        onRetry={onConfirm}
      />
    );
  return (
    <Dialog
      isOpen={isOpen}
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onClose}
    >
      <Dialog.Header>
        {register ? '이대로 등록할까요?' : '여기까지만 작성할까요?'}
      </Dialog.Header>
      <Dialog.Description>
        {register
          ? '등록한 경험과 자기소개서는 면접관이 질문을 만들 때 참고해요.'
          : '자소서를 채울수록 면접관은 더 심화된 질문을 할 수 있어요.'}
        <br />
        마이페이지에서 언제든 등록하고 수정할 수 있어요.
      </Dialog.Description>
      <Dialog.Footer>
        <Button
          size='large'
          display='block'
          variant='secondary'
          disabled={pending}
          onClick={onClose}
        >
          좀 더 쓸게요
        </Button>
        <Button
          size='large'
          display='block'
          variant='dark'
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? '출입증 발급 중…' : register ? '등록하기' : '확인'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
