import { IconHorizline2VerticalChatbubbleRectangularRightFill } from '@karrotmarket/react-monochrome-icon';
import type { ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import type { Candidate } from '@/types/question-sheet/candidate';
import { DocumentCounts, DocumentPeek } from './DocumentPeek';
import * as styles from './InterviewerQuestionPeek.css';

export function InterviewerQuestionPeek({
  candidates,
  label = '내 사전 질문',
  failure,
  defaultExpanded,
  counts,
  onOpen,
  onExpandedChange,
  status,
  className,
  onEdit,
  missingQuestions = false,
  isDetailOpen = false,
  realWaitingRoom = false,
}: {
  candidates: readonly Candidate[];
  label?: string;
  failure?: ReactNode;
  defaultExpanded?: boolean;
  counts: Record<string, number>;
  onOpen: () => void;
  onExpandedChange?: (expanded: boolean) => void;
  status?: string;
  className?: string;
  onEdit?: () => void;
  missingQuestions?: boolean;
  isDetailOpen?: boolean;
  realWaitingRoom?: boolean;
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return (
    <DocumentPeek
      failure={failure}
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
      description={
        onEdit
          ? '면접 시작 전까지 사전 질문을 작성해 주세요'
          : '대기실에서는 읽기만 할 수 있어요'
      }
      showBadge={!realWaitingRoom}
      expandOnHover={realWaitingRoom}
      isDetailOpen={isDetailOpen}
      notice={
        onEdit &&
        missingQuestions && (
          <Button variant='dark' size='small' onClick={onEdit}>
            사전질문을 작성해 주세요
          </Button>
        )
      }
      extraAction={
        onEdit && (
          <Button variant='secondary' display='block' onClick={onEdit}>
            사전질문 작성
          </Button>
        )
      }
      detailLabel='상세보기'
      preview={
        !status &&
        candidates.length > 0 && (
          <DocumentCounts
            tone='sky'
            items={candidates.map(({ id, label }) => ({
              id,
              label,
              value: `질문 ${counts[id] ?? 0}개`,
            }))}
          />
        )
      }
      onOpenDetail={onOpen}
      onExpandedChange={onExpandedChange}
    />
  );
}
