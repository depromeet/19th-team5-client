import { type ComponentProps, useState } from 'react';
import { Button } from '@/components/common/Button';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { ResumePanel } from '@/components/interview/ResumePanel';
import type { Candidate } from '@/types/question-sheet/candidate';
import type { QuestionDraft } from '@/types/question-sheet/questionDraft';
import { maxQuestions } from '@/utils/question-sheet/questionDraft';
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
  onAddQuestion: (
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
  onAddQuestion,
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
        onAddQuestion={onAddQuestion}
      />
    </DocumentOverlay>
  );
}

type Editor = { draft: QuestionDraft; status: 'editing' | 'saving' | 'failed' };

function WrittenQuestions({
  questionsByCandidate,
  candidates,
  onAddQuestion,
}: Pick<
  WrittenQuestionsOverlayProps,
  'questionsByCandidate' | 'candidates' | 'onAddQuestion'
>) {
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState(false);
  const [editors, setEditors] = useState<Record<string, Editor>>({});
  const candidate = candidates[index];
  const next = candidates[(index + 1) % candidates.length];
  if (!candidate) return null;
  const questions = questionsByCandidate[candidate.id] ?? [];
  const candidateId = candidate.id;
  const editor = editors[candidateId];
  const atLimit = questions.length >= maxQuestions;
  function start(text = '') {
    if (editor || atLimit) return;
    const draft = {
      id: crypto.randomUUID(),
      text,
      intent: '',
      answerGuide: '',
    };
    setEditors((prev) => ({
      ...prev,
      [candidateId]: { draft, status: 'editing' },
    }));
  }
  async function save() {
    if (!editor || editor.status === 'saving' || atLimit) return;
    setEditors((prev) => ({
      ...prev,
      [candidateId]: { ...editor, status: 'saving' },
    }));
    try {
      await onAddQuestion(candidateId, editor.draft);
      setEditors((prev) => {
        const next = { ...prev };
        delete next[candidateId];
        return next;
      });
    } catch {
      setEditors((prev) => ({
        ...prev,
        [candidateId]: { ...editor, status: 'failed' },
      }));
    }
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
          !atLimit &&
          (!history ||
            !!candidate.experiences?.length ||
            !!candidate.portfolios?.length) && (
            <QuestionSuggestions
              history={history}
              disabled={!!editor}
              onAdopt={start}
            />
          )
        }
      />
      <WrittenQuestionPanel
        candidateLabel={candidate.label}
        questions={questions}
        draft={editor?.draft}
        saving={editor?.status === 'saving'}
        failed={editor?.status === 'failed'}
        total={candidates.length}
        completed={
          candidates.filter(({ id }) => questionsByCandidate[id]?.length).length
        }
        onStart={() => start()}
        onChange={(patch) => {
          if (!editor) return;
          setEditors((prev) => ({
            ...prev,
            [candidateId]: {
              draft: { ...editor.draft, ...patch },
              status: 'editing',
            },
          }));
        }}
        onSave={save}
        footer={footer}
      />
    </div>
  );
}
