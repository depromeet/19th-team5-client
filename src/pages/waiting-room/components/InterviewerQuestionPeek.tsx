import { IconHorizline2VerticalChatbubbleRectangularRightFill } from '@karrotmarket/react-monochrome-icon';
import type { Candidate } from '@/types/question-sheet/candidate';
import { DocumentPeek } from './DocumentPeek';
import * as styles from './InterviewerQuestionPeek.css';

export function InterviewerQuestionPeek({
  candidates,
  label = '내 사전 질문',
  defaultExpanded,
  counts,
  onOpen,
  onExpandedChange,
  status,
  className,
}: {
  candidates: readonly Candidate[];
  label?: string;
  defaultExpanded?: boolean;
  counts: Record<string, number>;
  onOpen: () => void;
  onExpandedChange?: (expanded: boolean) => void;
  status?: string;
  className?: string;
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return (
    <DocumentPeek
      defaultExpanded={defaultExpanded}
      className={[styles.root, className].filter(Boolean).join(' ')}
      tone='interviewer'
      icon={
        <IconHorizline2VerticalChatbubbleRectangularRightFill
          size={48}
          aria-hidden='true'
        />
      }
      label={label}
      headerIcon={
        <IconHorizline2VerticalChatbubbleRectangularRightFill
          size={20}
          aria-hidden='true'
        />
      }
      title={status ?? `작성한 질문 ${total}개`}
      description='대기실에서는 읽기만 할 수 있어요'
      detailLabel='상세보기'
      preview={
        !status &&
        candidates.length > 0 && (
          <div className={styles.counts}>
            {candidates.map(({ id, label }) => (
              <div className={styles.row} key={id}>
                <span>{label}</span>
                <strong>질문 {counts[id] ?? 0}개</strong>
              </div>
            ))}
          </div>
        )
      }
      onOpenDetail={onOpen}
      onExpandedChange={onExpandedChange}
    />
  );
}
