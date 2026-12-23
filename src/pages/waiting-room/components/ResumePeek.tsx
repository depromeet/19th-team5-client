import { IconIdCard } from '@/assets/icons';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as styles from '../WaitingRoomPage.css';
import { DocumentPeek, ResumePreview } from './DocumentPeek';
import * as previewStyles from './DocumentPeek.css';

export function ResumePeek({
  resume,
  isExample = false,
  isMember = false,
  isDetailOpen = false,
  defaultExpanded,
  failed,
  onExpandedChange,
  onOpenDetail,
}: {
  resume?: Candidate;
  isExample?: boolean;
  isMember?: boolean;
  isDetailOpen?: boolean;
  defaultExpanded?: boolean;
  failed?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onOpenDetail: () => void;
}) {
  const first = resume?.resume[0];
  const letters = resume?.resume.length ?? 0;
  const experiences = resume?.experiences?.length ?? 0;
  const portfolios = resume?.portfolios?.length ?? 0;
  const total = letters + experiences + portfolios;
  return (
    <DocumentPeek
      defaultExpanded={defaultExpanded}
      expandOnHover={isMember}
      isDetailOpen={isDetailOpen}
      className={styles.documentPeek}
      tone='interviewee'
      icon={<IconIdCard width={48} height={48} aria-hidden='true' />}
      headerIcon={<IconIdCard width={20} height={20} aria-hidden='true' />}
      label={isExample ? '예시 자기소개서' : '내 자소서'}
      title={
        resume
          ? isMember
            ? `내가 제출한 서류 ${total}개`
            : `자기소개서 ${letters}문항`
          : failed
            ? '서류를 불러오지 못했어요'
            : '서류를 불러오고 있어요'
      }
      description={
        resume
          ? isExample
            ? `경험 · 경력 ${resume.experiences?.length ?? 0}개 · 연습용`
            : isMember
              ? '면접관도 같은 서류를 보고 질문해요'
              : `이력·포트폴리오 ${portfolios}개 · 면접관에게 공유됨`
          : '면접관에게 공유되는 내 서류예요'
      }
      preview={
        <>
          {isMember && resume && (
            <dl className={previewStyles.resumeCounts}>
              <div>
                <dt>자기소개서</dt>
                <dd>{letters}문항</dd>
              </div>
              <div>
                <dt>경험 · 경력</dt>
                <dd>{experiences}개</dd>
              </div>
              <div>
                <dt>이력 · 포트폴리오</dt>
                <dd>PDF {portfolios}개</dd>
              </div>
            </dl>
          )}
          {!isMember && first && (
            <ResumePreview
              question={
                first.question ? `Q1. ${first.question}` : '자기소개서 1'
              }
              answer={first.answer}
            />
          )}
        </>
      }
      onExpandedChange={onExpandedChange}
      onOpenDetail={onOpenDetail}
    />
  );
}
