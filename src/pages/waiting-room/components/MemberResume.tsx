import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { experiences, letters, listFiles } from '@/apis/profileApi';
import { Button } from '@/components/common/Button';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { queryClient } from '@/queries/queryClient';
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
  const query = useQuery(
    {
      queryKey: ['waiting-room', email, 'my-documents'],
      enabled: !!email && (expanded || isOpen),
      queryFn: async ({ signal }) => {
        const [answers, history, files] = await Promise.all([
          letters.list(signal),
          experiences.list(signal),
          listFiles(signal),
        ]);
        return {
          resume: answers.map(({ content }) => ({ answer: content })),
          experiences: history,
          portfolios: files.map(({ id, fileName }) => ({
            memberFileId: id,
            fileName,
          })),
        };
      },
      retry: false,
      gcTime: 0,
    },
    queryClient,
  );
  const resume: Candidate | undefined = query.isSuccess
    ? {
        id: 'me',
        label: `${nickname} (나)`,
        avatar,
        summary: '면접자',
        ...query.data,
      }
    : undefined;
  return (
    <>
      <ResumePeek
        resume={resume}
        variant='member'
        isDetailOpen={isOpen}
        failed={query.isError}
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
          {query.isError ? (
            <p role='alert'>
              서류를 불러오지 못했어요.{' '}
              <Button onClick={() => void query.refetch()}>다시 조회</Button>
            </p>
          ) : (
            <p role='status'>서류를 불러오고 있어요.</p>
          )}
        </DocumentOverlay>
      )}
    </>
  );
}
