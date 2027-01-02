import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/components/review/ReviewLayout.css';
import type { FeedbackDialog } from '../hooks/useFeedbackEditor';

const copy = {
  blank: {
    title: '아직 고르지 않은 항목이 있어요',
    description: '좋았던 점과 아쉬운 점을 1개 이상 골라야 제출할 수 있어요.',
  },
  confirm: {
    title: '평가를 모두 마쳤나요?',
    description:
      '제출하면 피드백을 고칠 수 없어요. 피드백은 각 면접자에게만 보여요.',
  },
};

/** 제출하기를 눌렀을 때의 안내. 빈칸, 최종 확인를 보여 준다. */
export function FeedbackSubmitDialog({
  dialog,
  onClose,
  onSubmit,
}: {
  dialog: Extract<FeedbackDialog, { type: 'blank' | 'confirm' }>;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const { title, description } = copy[dialog.type];
  return (
    <Dialog className={styles.dialog} isOpen onCancel={onClose}>
      <Dialog.Header>{title}</Dialog.Header>
      <Dialog.Description>{description}</Dialog.Description>
      <Dialog.Footer className={styles.dialogActions}>
        {dialog.type === 'blank' ? (
          <Button variant='dark' size='large' display='block' onClick={onClose}>
            계속 작성하기
          </Button>
        ) : (
          <>
            <Button
              variant='secondary'
              size='large'
              display='block'
              onClick={onClose}
            >
              계속 작성하기
            </Button>
            <Button
              variant='dark'
              size='large'
              display='block'
              onClick={onSubmit}
            >
              제출하기
            </Button>
          </>
        )}
      </Dialog.Footer>
    </Dialog>
  );
}
