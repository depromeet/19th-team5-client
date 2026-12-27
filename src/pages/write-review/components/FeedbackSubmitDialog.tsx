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

/** 제출하기를 눌렀을 때의 안내. 빈칸, 최종 확인, 일부 제출 실패를 보여 준다. */
export function FeedbackSubmitDialog({
  dialog,
  onClose,
  onSubmit,
}: {
  dialog: Extract<FeedbackDialog, { type: 'blank' | 'confirm' | 'failed' }>;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const { title, description } =
    dialog.type === 'failed'
      ? {
          title: `${dialog.count}명의 피드백을 제출하지 못했어요`,
          description:
            '제출한 피드백은 그대로 전달돼요. 남은 피드백을 다시 제출해 주세요.',
        }
      : copy[dialog.type];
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
              {dialog.type === 'failed' ? '다시 제출하기' : '제출하기'}
            </Button>
          </>
        )}
      </Dialog.Footer>
    </Dialog>
  );
}
