import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from './MicPermissionDialog.css';

const guidance = {
  denied: {
    title: '마이크 권한이 꺼져 있어요',
    description: '면접에 참여하려면 마이크가 꼭 필요해요.',
  },
  'no-device': {
    title: '연결된 마이크가 없어요',
    description: '마이크를 연결한 뒤 다시 확인해주세요.',
  },
  error: {
    title: '마이크를 사용할 수 없어요',
    description: '브라우저와 기기의 마이크 설정을 확인한 뒤 다시 시도해주세요.',
  },
};

const steps = [
  '주소창 왼쪽 자물쇠 아이콘을 눌러요',
  '마이크를 “허용”으로 바꿔요',
  '아래 버튼으로 다시 확인해요',
];

type MicPermissionDialogProps = {
  isOpen: boolean;
  reason?: keyof typeof guidance;
  isChecking: boolean;
  retryClassName?: string;
  onRetry: () => void;
  retryLabel?: string;
  skipLabel?: string;
  onSkip?: () => void;
};

/** 마이크를 사용할 수 없는 이유에 맞게 안내하고 다시 연결한다. */
export function MicPermissionDialog({
  isOpen,
  reason = 'denied',
  isChecking,
  onRetry,
  retryClassName,
  retryLabel = '다시 확인하기',
  skipLabel = '나중에 하기',
  onSkip,
}: MicPermissionDialogProps) {
  const { title, description } = guidance[reason];
  return (
    <Dialog isOpen={isOpen} className={styles.dialog}>
      <Dialog.Header className={styles.centeredText}>{title}</Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {description}
      </Dialog.Description>
      {reason === 'denied' && (
        <Dialog.Body>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li key={step} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden='true'>
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Dialog.Body>
      )}
      <Dialog.Footer>
        {onSkip && (
          <Button variant='secondary' size='large' onClick={onSkip}>
            {skipLabel}
          </Button>
        )}
        <Button
          variant='dark'
          size='large'
          display='block'
          className={retryClassName}
          disabled={isChecking}
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
