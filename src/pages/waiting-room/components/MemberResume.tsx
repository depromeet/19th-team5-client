import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { experiences, letters, listFiles } from '@/apis/profileApi';
import { FloatingError } from '@/components/common/ReadError';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { Candidate } from '@/types/question-sheet/candidate';
import type { Avatar } from '@/types/signup';
import { MyResumeOverlay } from './MyResumeOverlay';
import { ResumePeek } from './ResumePeek';

export function MemberResume({
  nickname,
  avatar,
  headerHeight,
  isOpen,
  remainingSeconds,
  onOpen,
  onClose,
}: {
  nickname: string;
  avatar: Avatar;
  headerHeight?: number;
  isOpen: boolean;
  remainingSeconds?: number;
  onOpen: () => void;
  onClose: () => void;
}) {
  const email = useAuthStore((s) => s.email);
  const [expanded, setExpanded] = useState(false);
  const enabled = !!email && (expanded || isOpen);
  const [answers, history, files] = useQueries(
    {
      queries: [
        {
          queryKey: ['waiting-room', email, 'letters'],
          queryFn: ({ signal }) => letters.list(signal),
          enabled,
          gcTime: 0,
        },
        {
          queryKey: ['waiting-room', email, 'experiences'],
          queryFn: ({ signal }) => experiences.list(signal),
          enabled,
          gcTime: 0,
        },
        {
          queryKey: ['waiting-room', email, 'portfolios'],
          queryFn: ({ signal }) => listFiles(signal),
          enabled,
          gcTime: 0,
        },
      ],
    },
    queryClient,
  );
  const failures = failedReads(answers, history, files);
  const failure = failures.length ? (
    <FloatingError queries={failures} title='서류를 불러오지 못했어요.' />
  ) : undefined;
  const resume: Candidate | undefined =
    answers.data && history.data && files.data && !failure
      ? {
          id: 'me',
          label: `${nickname} (나)`,
          avatar,
          summary: '면접자',
          resume: answers.data.map(({ content }) => ({ answer: content })),
          experiences: history.data,
          portfolios: files.data.map(({ id, fileName }) => ({
            memberFileId: id,
            fileName,
          })),
        }
      : undefined;
  return (
    <>
      <ResumePeek
        resume={resume}
        variant='member'
        isDetailOpen={isOpen}
        failure={failure}
        onExpandedChange={setExpanded}
        onOpenDetail={onOpen}
      />
      {resume ? (
        <MyResumeOverlay
          isOpen={isOpen}
          headerHeight={headerHeight}
          remainingSeconds={remainingSeconds}
          resume={resume}
          onClose={onClose}
        />
      ) : (
        <DocumentOverlay
          isOpen={isOpen}
          title='내 자소서'
          background='aurora'
          topOffset={headerHeight}
          remainingSeconds={remainingSeconds}
          onClose={onClose}
        >
          {failure ?? <p role='status'>서류를 불러오고 있어요.</p>}
        </DocumentOverlay>
      )}
    </>
  );
}
