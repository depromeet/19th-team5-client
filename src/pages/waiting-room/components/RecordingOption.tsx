import { useId } from 'react';
import { Button } from '@/components/common/Button';
import { Checkbox } from '@/components/common/Checkbox';
import { Dialog } from '@/components/common/Dialog';
import * as styles from './RecordingOption.css';

type RecordingOptionProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** 답변 녹음 동의 체크박스. 실제 녹음·업로드는 면접 중 녹음 기능에서 맡는다. */
export function RecordingOption({ checked, onChange }: RecordingOptionProps) {
  const checkboxId = useId();
  const descriptionId = useId();
  return (
    <label className={styles.option} htmlFor={checkboxId}>
      <Checkbox
        id={checkboxId}
        checked={checked}
        aria-describedby={descriptionId}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.copy}>
        <span className={styles.label}>내 답변 녹음으로 기록하기 (선택)</span>
        <span id={descriptionId} className={styles.description}>
          면접 후 질문카드에서 내 답변을 다시 들을 수 있어요
        </span>
      </span>
    </label>
  );
}

type RecordingConsentDialogProps = {
  isOpen: boolean;
  onDecline: () => void;
  onConfirm: () => void;
};

export function RecordingConsentDialog({
  isOpen,
  onDecline,
  onConfirm,
}: RecordingConsentDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onDecline}
    >
      <Dialog.Header className={styles.centeredText}>
        이번 면접, 내 답변을 녹음할까요?
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        면접 중 내 목소리만 녹음돼요. 녹음 파일은 나만 들을 수 있어요.
      </Dialog.Description>
      <Dialog.Footer>
        <Button
          variant='secondary'
          size='large'
          display='block'
          onClick={onDecline}
        >
          녹음하지 않음
        </Button>
        <Button variant='dark' size='large' display='block' onClick={onConfirm}>
          녹음하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
