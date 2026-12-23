import { IconIdCard } from '@/assets/icons';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as styles from '../WaitingRoomPage.css';
import { DocumentPeek, ResumePreview } from './DocumentPeek';

export function ResumePeek({
  resume,
  isExample = false,
  defaultExpanded,
  failed,
  onExpandedChange,
  onOpenDetail,
}: {
  resume?: Candidate;
  isExample?: boolean;
  defaultExpanded?: boolean;
  failed?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onOpenDetail: () => void;
}) {
  const first = resume?.resume[0];
  return (
    <DocumentPeek
      defaultExpanded={defaultExpanded}
      className={styles.documentPeek}
      tone='interviewee'
      icon={<IconIdCard width={48} height={48} aria-hidden='true' />}
      headerIcon={<IconIdCard width={20} height={20} aria-hidden='true' />}
      label={isExample ? '예시 자기소개서' : '내 자소서'}
      title={
        resume
          ? `자기소개서 ${resume.resume.length}문항`
          : failed
            ? '서류를 불러오지 못했어요'
            : '서류를 불러오고 있어요'
      }
      description={
        resume
          ? isExample
            ? `경험 · 경력 ${resume.experiences?.length ?? 0}개 · 연습용`
            : `이력·포트폴리오 ${resume.portfolios?.length ?? 0}개 · 면접관에게 공유됨`
          : '면접관에게 공유되는 내 서류예요'
      }
      preview={
        first && (
          <ResumePreview
            question={first.question ? `Q1. ${first.question}` : '자기소개서 1'}
            answer={first.answer}
          />
        )
      }
      onExpandedChange={onExpandedChange}
      onOpenDetail={onOpenDetail}
    />
  );
}
