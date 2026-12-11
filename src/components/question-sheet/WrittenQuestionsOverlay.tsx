import { type ComponentProps, useState } from 'react';
import { Button } from '@/components/common/Button';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { ResumePanel } from '@/components/interview/ResumePanel';
import type { Candidate } from '@/types/question-sheet/candidate';
import type { QuestionDraft } from '@/types/question-sheet/questionDraft';
import { FirstQuestionPanel } from './FirstQuestionPanel';
import * as panelStyles from './QuestionPanel.css';
import * as sheetStyles from './QuestionSheet.css';
import * as styles from './QuestionSheetLayout.css';
import { QuestionSuggestions } from './QuestionSuggestions';
import { WrittenQuestionPanel } from './WrittenQuestionPanel';

type WrittenQuestionsOverlayProps = {
  isOpen: boolean;
  questionsByCandidate: Readonly<
    Record<string, ComponentProps<typeof WrittenQuestionPanel>['questions']>
  >;
  candidates: readonly Candidate[];
  remainingSeconds?: number;
  onSaveFirst: (
    candidateId: string,
    draft: QuestionDraft,
  ) => void | Promise<void>;
  onClose: () => void;
};

export function WrittenQuestionsOverlay({
  isOpen,
  questionsByCandidate,
  candidates,
  remainingSeconds,
  onSaveFirst,
  onClose,
}: WrittenQuestionsOverlayProps) {
  return (
    <DocumentOverlay
      isOpen={isOpen}
      title='작성한 질문지'
      remainingSeconds={remainingSeconds}
      onClose={onClose}
    >
      <WrittenQuestions
        questionsByCandidate={questionsByCandidate}
        candidates={candidates}
        onSaveFirst={onSaveFirst}
      />
    </DocumentOverlay>
  );
}

function WrittenQuestions({
  questionsByCandidate,
  candidates,
  onSaveFirst,
}: Pick<
  WrittenQuestionsOverlayProps,
  'questionsByCandidate' | 'candidates' | 'onSaveFirst'
>) {
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, QuestionDraft>>({});
  const candidate = candidates[index];
  const next = candidates[(index + 1) % candidates.length];
  if (!candidate) return null;
  const questions = questionsByCandidate[candidate.id] ?? [];
  const candidateId = candidate.id;
  function start(text = '') {
    const draft = {
      id: crypto.randomUUID(),
      text,
      intent: '',
      answerGuide: '',
    };
    setDrafts((prev) => ({ ...prev, [candidateId]: draft }));
  }
  const footer = next && candidates.length > 1 && (
    <div className={panelStyles.footer}>
      <Button
        variant='dark'
        size='large'
        onClick={() => {
          setIndex((n) => (n + 1) % candidates.length);
          setHistory(false);
        }}
      >
        <AvatarPortrait size='small' className={sheetStyles.nextAvatar} />
        {next.label}로 변경
      </Button>
    </div>
  );
  return (
    <div className={styles.columns}>
      <ResumePanel
        key={`resume-${candidate.id}`}
        candidate={candidate}
        variant='interviewer'
        onTabChange={setHistory}
        footer={
          !questions.length &&
          (!history ||
            !!candidate.experiences?.length ||
            !!candidate.portfolios?.length) && (
            <QuestionSuggestions
              history={history}
              disabled={!!drafts[candidateId]}
              onAdopt={start}
            />
          )
        }
      />
      {questions.length ? (
        <WrittenQuestionPanel
          candidateLabel={candidate.label}
          questions={questions}
          footer={footer}
        />
      ) : (
        <FirstQuestionPanel
          key={candidate.id}
          candidateLabel={candidate.label}
          draft={drafts[candidate.id]}
          total={candidates.length}
          completed={
            candidates.filter(({ id }) => questionsByCandidate[id]?.length)
              .length
          }
          onStart={() => start()}
          onChange={(patch) =>
            setDrafts((prev) => ({
              ...prev,
              [candidate.id]: { ...prev[candidate.id], ...patch },
            }))
          }
          onSave={(draft) => onSaveFirst(candidate.id, draft)}
          footer={footer}
        />
      )}
    </div>
  );
}
