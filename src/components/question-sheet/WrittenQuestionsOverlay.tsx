import { type ComponentProps, useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { ResumePanel } from '@/components/interview/ResumePanel';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as panelStyles from './QuestionPanel.css';
import * as sheetStyles from './QuestionSheet.css';
import * as styles from './QuestionSheetLayout.css';
import { WrittenQuestionPanel } from './WrittenQuestionPanel';

type WrittenQuestionsOverlayProps = {
  isOpen: boolean;
  questionsByCandidate: Readonly<
    Record<string, ComponentProps<typeof WrittenQuestionPanel>['questions']>
  >;
  candidates: readonly Candidate[];
  remainingSeconds?: number;
  closeAction?: ComponentProps<typeof DocumentOverlay>['closeAction'];
  onClose: () => void;
  onEdit?: (candidateId: string) => void;
  topOffset?: number;
  background?: 'aurora';
};

export function WrittenQuestionsOverlay({
  isOpen,
  questionsByCandidate,
  candidates,
  remainingSeconds,
  closeAction,
  onClose,
  onEdit,
  topOffset,
  background,
}: WrittenQuestionsOverlayProps) {
  return (
    <DocumentOverlay
      isOpen={isOpen}
      title='작성한 질문지'
      topOffset={topOffset}
      background={background}
      remainingSeconds={remainingSeconds}
      closeAction={closeAction}
      onClose={onClose}
    >
      <WrittenQuestions
        questionsByCandidate={questionsByCandidate}
        candidates={candidates}
        onEdit={onEdit}
      />
    </DocumentOverlay>
  );
}

function CandidateAvatar({ avatar }: Pick<Candidate, 'avatar'>) {
  return (
    <Avatar
      className={sheetStyles.candidateAvatar}
      imageUrl={avatar && getCharacterPortrait('interviewee', avatar)}
    />
  );
}

function WrittenQuestions({
  questionsByCandidate,
  candidates,
  onEdit,
}: Pick<
  WrittenQuestionsOverlayProps,
  'questionsByCandidate' | 'candidates' | 'onEdit'
>) {
  const [candidateId, setCandidateId] = useState(candidates[0]?.id);
  const index = Math.max(
    0,
    candidates.findIndex(({ id }) => id === candidateId),
  );
  const candidate = candidates[index];
  const next = candidates[(index + 1) % candidates.length];
  if (!candidate) return null;
  return (
    <div className={styles.columns}>
      <ResumePanel
        key={candidate.id}
        candidate={candidate}
        portrait={<CandidateAvatar avatar={candidate.avatar} />}
        variant='interviewer'
      />
      <WrittenQuestionPanel
        candidateLabel={candidate.label}
        canEdit={!!onEdit}
        questions={questionsByCandidate[candidate.id] ?? []}
        footer={
          <div className={panelStyles.footer}>
            {onEdit && (
              <Button
                variant='secondary'
                size='large'
                onClick={() => onEdit(candidate.id)}
              >
                사전질문 작성
              </Button>
            )}
            {next && candidates.length > 1 && (
              <Button
                variant='dark'
                size='large'
                onClick={() => setCandidateId(next.id)}
              >
                <CandidateAvatar avatar={next.avatar} />
                {next.label}로 변경
              </Button>
            )}
          </div>
        }
      />
    </div>
  );
}
