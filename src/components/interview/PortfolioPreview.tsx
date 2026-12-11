import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import type { ResumePortfolio } from '@/types/question-sheet/candidate';
import * as styles from './PortfolioPreview.css';

/** 기존 파일 주소만 사용한다. 새 업로드나 내려받기 API는 만들지 않는다. */
export function PortfolioPreview({
  file,
  candidateLabel,
  onClose,
}: {
  file: ResumePortfolio;
  candidateLabel: string;
  onClose: () => void;
}) {
  const available =
    /^https:\/\//i.test(file.downloadUrl) &&
    Date.parse(file.expiresAt) > Date.now();
  return (
    <Dialog
      isOpen
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onClose}
    >
      <div className={styles.header}>
        <span className={styles.pdf}>PDF</span>
        <div>
          <Dialog.Header className={styles.title}>
            {file.fileName}
          </Dialog.Header>
          <Dialog.Description className={styles.description}>
            {candidateLabel} · 읽기 전용
          </Dialog.Description>
        </div>
        <Button
          variant='text'
          className={styles.close}
          aria-label='포트폴리오 닫기'
          onClick={onClose}
        >
          <IconXmarkLine size={24} />
        </Button>
      </div>
      <div className={styles.preview}>
        {available ? (
          <iframe
            className={styles.frame}
            src={file.downloadUrl}
            title={file.fileName}
          />
        ) : (
          <p>미리보기를 불러올 수 없어요. 서류를 다시 열어 주세요.</p>
        )}
      </div>
    </Dialog>
  );
}
