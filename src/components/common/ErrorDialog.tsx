import { Button } from './Button';
import { Dialog } from './Dialog';
import * as styles from './ErrorDialog.css';

type Props = {
  title: string;
  description?: string;
  pending?: boolean;
  onClose: () => void;
  onRetry: () => void;
};

export function ErrorDialog({
  title,
  description = '잠시 후 다시 시도해 주세요.',
  pending,
  onClose,
  onRetry,
}: Props) {
  return (
    <Dialog
      className={styles.dialog}
      isOpen
      closedby='closerequest'
      onCancel={() => !pending && onClose()}
    >
      <Dialog.Header className={styles.title}>{title}</Dialog.Header>
      <Dialog.Description role='alert'>{description}</Dialog.Description>
      <Dialog.Footer>
        <Button
          size='large'
          display='block'
          variant='secondary'
          disabled={pending}
          onClick={onClose}
        >
          닫기
        </Button>
        <Button
          size='large'
          display='block'
          disabled={pending}
          onClick={onRetry}
        >
          {pending ? '다시 시도 중…' : '다시 시도'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
