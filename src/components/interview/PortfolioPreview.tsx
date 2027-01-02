import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { getFileLink } from '@/apis/profileApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { FloatingError } from '@/components/common/ReadError';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { CandidatePortfolio } from '@/types/question-sheet/candidate';
import { isPortfolioLinkAvailable } from '@/utils/portfolioLink';
import * as styles from './PortfolioPreview.css';

/** 기존 파일 주소만 사용한다. 새 업로드나 내려받기 API는 만들지 않는다. */
export function PortfolioPreview({
  file,
  candidateLabel,
  onClose,
}: {
  file: CandidatePortfolio;
  candidateLabel: string;
  onClose: () => void;
}) {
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
          variant='ghost'
          className={styles.close}
          aria-label='포트폴리오 닫기'
          onClick={onClose}
        >
          <IconXmarkLine size={24} />
        </Button>
      </div>
      <div className={styles.preview}>
        {'memberFileId' in file ? (
          <MemberPortfolioFrame id={file.memberFileId} name={file.fileName} />
        ) : (
          <PreviewFrame name={file.fileName} link={file} />
        )}
      </div>
    </Dialog>
  );
}

function MemberPortfolioFrame({ id, name }: { id: number; name: string }) {
  const email = useAuthStore((s) => s.email);
  const query = useQuery(
    {
      queryKey: ['portfolio-preview', email, id],
      queryFn: ({ signal }) => getFileLink(id, signal),
      enabled: !!email,

      gcTime: 0,
    },
    queryClient,
  );
  const failures = failedReads(query);
  if (failures.length)
    return (
      <FloatingError queries={failures} title='미리보기를 불러오지 못했어요.' />
    );
  if (query.isPending) return <p>포트폴리오를 불러오고 있어요.</p>;
  return <PreviewFrame name={name} link={query.data} />;
}

function PreviewFrame({
  name,
  link,
}: {
  name: string;
  link?: { downloadUrl: string; expiresAt: string };
}) {
  return link && isPortfolioLinkAvailable(link) ? (
    <iframe className={styles.frame} src={link.downloadUrl} title={name} />
  ) : (
    <p>미리보기를 불러올 수 없어요. 서류를 다시 열어 주세요.</p>
  );
}
