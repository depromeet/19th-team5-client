import type { ReactNode } from 'react';
import { IconIdCard } from '@/assets/icons';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as styles from '../WaitingRoomPage.css';
import { DocumentCounts, DocumentPeek, ResumePreview } from './DocumentPeek';

export function ResumePeek({
  resume,
  variant = 'offline',
  isDetailOpen = false,
  failure,
  defaultExpanded,

  onExpandedChange,
  onOpenDetail,
}: {
  resume?: Candidate;
  variant?: 'offline' | 'member' | 'tutorial';
  isDetailOpen?: boolean;
  failure?: ReactNode;
  defaultExpanded?: boolean;

  onExpandedChange?: (expanded: boolean) => void;
  onOpenDetail: () => void;
}) {
  const first = resume?.resume[0];
  const letters = resume?.resume.length ?? 0;
  const experiences = resume?.experiences?.length ?? 0;
  const portfolios = resume?.portfolios?.length ?? 0;
  const member = variant === 'member';
  const tutorial = variant === 'tutorial';
  const showsCounts = member || tutorial;
  // 튜토리얼은 제출 서류의 두 분류를 예시로 보여 주고, 회원은 실제 등록 건수를 보여 준다.
  const total = tutorial
    ? Number(letters > 0) + Number(experiences > 0 || portfolios > 0)
    : letters + experiences + portfolios;
  const rows = [
    { id: 'letters', label: '자기소개서', value: `${letters}문항` },
    ...(member
      ? [{ id: 'experiences', label: '경험 · 경력', value: `${experiences}개` }]
      : []),
    {
      id: 'portfolios',
      label: '이력 · 포트폴리오',
      value: `PDF ${portfolios}개`,
    },
  ];
  return (
    <DocumentPeek
      failure={failure}
      defaultExpanded={defaultExpanded}
      expandOnHover={member}
      isDetailOpen={isDetailOpen}
      className={tutorial ? undefined : styles.documentPeek}
      tone='interviewee'
      icon={<IconIdCard width={48} height={48} aria-hidden='true' />}
      headerIcon={
        <IconIdCard
          width={tutorial ? 24 : 20}
          height={tutorial ? 24 : 20}
          aria-hidden='true'
        />
      }
      label='내 자소서'
      title={
        resume
          ? showsCounts
            ? `내가 제출한 서류 ${total}개`
            : `자기소개서 ${letters}문항`
          : '서류를 불러오고 있어요'
      }
      description={
        resume
          ? showsCounts
            ? '면접관도 같은 서류를 보고 질문해요'
            : `이력·포트폴리오 ${portfolios}개 · 면접관에게 공유됨`
          : '면접관에게 공유되는 내 서류예요'
      }
      detailLabel={tutorial ? '상세보기' : undefined}
      preview={
        showsCounts && resume ? (
          <DocumentCounts items={rows} tone={tutorial ? 'sky' : 'neutral'} />
        ) : (
          first && (
            <ResumePreview
              question={
                first.question ? `Q1. ${first.question}` : '자기소개서 1'
              }
              answer={first.answer}
            />
          )
        )
      }
      onExpandedChange={onExpandedChange}
      onOpenDetail={onOpenDetail}
    />
  );
}
