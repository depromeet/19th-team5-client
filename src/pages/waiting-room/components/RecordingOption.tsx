import { useId } from 'react';
import { Button } from '@/components/common/Button';
import { Checkbox } from '@/components/common/Checkbox';
import { Dialog } from '@/components/common/Dialog';
import * as styles from './RecordingOption.css';

type RecordingOptionProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** 녹음 선택 표시만 담당한다. 동의 저장·녹음·업로드는 연결하지 않는다. */
export function RecordingOption({ checked, onChange }: RecordingOptionProps) {
  const checkboxId = useId();
  const descriptionId = useId();
  return (
    <label className={styles.option} htmlFor={checkboxId}>
      <Checkbox
        id={checkboxId}
        className={styles.checkbox}
        checked={checked}
        aria-describedby={descriptionId}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.copy}>
        <span className={styles.label}>내 답변 녹음으로 기록하기</span>
        <span id={descriptionId} className={styles.description}>
          면접 후 질문카드에서 내 답변을 다시 들을 수 있어요 (선택)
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
        면접 중 내 목소리만 녹음돼요. 녹음 파일은 나만 들을 수 있고,
        <br />
        마이페이지에서 언제든 지울 수 있어요.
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
