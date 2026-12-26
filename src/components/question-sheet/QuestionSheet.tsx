import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { ResumePanel } from '@/components/interview/ResumePanel';
import { SheetCountdown } from '@/components/interview/SheetCountdown';
import { useCandidateQuestions } from '@/hooks/question-sheet/useCandidateQuestions';
import {
  getQuestionSheetState,
  useQuestionSheetStore,
} from '@/stores/question-sheet/questionSheetStore';
import type { Candidate } from '@/types/question-sheet/candidate';
import {
  hasUnfinishedQuestion,
  isFinishedQuestion,
  maxQuestions,
} from '@/utils/question-sheet/questionDraft';
import type { QuestionSelection } from './QuestionCard';
import { QuestionPanel } from './QuestionPanel';
import * as styles from './QuestionSheet.css';
import * as layout from './QuestionSheetLayout.css';
import { QuestionSuggestions } from './QuestionSuggestions';

export type QuestionSheetProps = {
  interviewId: string;
  candidates: readonly Candidate[];
  initialCandidateId?: string;
  titleId?: string;
  timerLabel: string;
  remainingSeconds: number;
  closesAt?: number;
  exitLabel: string;
  finishDescription: string;
  onExit: () => void;
};

export function QuestionSheet({
  interviewId,
  candidates,
  initialCandidateId,
  titleId,
  timerLabel,
  remainingSeconds,
  closesAt = Infinity,
  exitLabel,
  finishDescription,
  onExit,
}: QuestionSheetProps) {
  const [candidateIndex, setCandidateIndex] = useState(() =>
    Math.max(
      0,
      candidates.findIndex(({ id }) => id === initialCandidateId),
    ),
  );
  const [selection, setSelection] = useState<QuestionSelection>(null);
  const [history, setHistory] = useState(false);
  const [dialog, setDialog] = useState<'unsaved' | 'exit' | 'soon' | null>(
    null,
  );
  const [reminded, setReminded] = useState(false);
  const removeUnfinished = useQuestionSheetStore(
    (state) => state.removeUnfinished,
  );
  const sheets = useQuestionSheetStore((state) => state.sheets[interviewId]);
  const addQuestion = useQuestionSheetStore((state) => state.addQuestion);
  const updateQuestion = useQuestionSheetStore((state) => state.updateQuestion);
  const candidate = candidates[candidateIndex];
  const questions = useCandidateQuestions(interviewId, candidate?.id ?? '');
  const completedCount = candidates.filter(({ id }) =>
    sheets?.[id]?.some(isFinishedQuestion),
  ).length;
  const missingCandidate = candidates.find(
    ({ id }) => !sheets?.[id]?.some(isFinishedQuestion),
  );
  const nextCandidate = candidates[(candidateIndex + 1) % candidates.length];

  if (
    !reminded &&
    dialog === null &&
    remainingSeconds <= 5 * 60 &&
    remainingSeconds > 0 &&
    missingCandidate
  ) {
    setReminded(true);
    setDialog('soon');
  }

  useEffect(
    () => () => {
      if (Date.now() >= closesAt) removeUnfinished(interviewId);
    },
    [closesAt, interviewId, removeUnfinished],
  );

  function selectCandidate(index: number) {
    setCandidateIndex(index);
    setSelection(null);
    setHistory(false);
  }
  function hasUnsavedQuestion() {
    return hasUnfinishedQuestion(
      getQuestionSheetState().sheets[interviewId] ?? {},
    );
  }
  function exit() {
    removeUnfinished(interviewId);
    onExit();
  }
  function adopt(text: string) {
    if (!candidate || Date.now() >= closesAt) return;
    const id = addQuestion(interviewId, candidate.id);
    if (!id) return;
    updateQuestion(interviewId, candidate.id, id, { text });
    setSelection({ id, mode: 'editing' });
  }
  return (
    <div className={styles.sheet}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          면접 준비해볼까요?
        </h2>
        <SheetCountdown label={timerLabel} seconds={remainingSeconds} />
      </div>
      {candidate && (
        <div className={layout.columns}>
          <ResumePanel
            key={`resume-${candidate.id}`}
            candidate={candidate}
            variant='interviewer'
            onTabChange={setHistory}
            footer={
              (!history ||
                !!candidate.experiences?.length ||
                !!candidate.portfolios?.length) && (
                <QuestionSuggestions
                  history={history}
                  disabled={questions.length >= maxQuestions}
                  onAdopt={adopt}
                />
              )
            }
          />
          <QuestionPanel
            key={`questions-${candidate.id}`}
            interviewId={interviewId}
            candidateId={candidate.id}
            candidateLabel={candidate.label}
            closesAt={closesAt}
            completedCount={completedCount}
            candidateCount={candidates.length}
            selection={selection}
            onSelect={setSelection}
            footer={
              <>
                <Button
                  variant='secondary'
                  size='large'
                  onClick={() =>
                    setDialog(hasUnsavedQuestion() ? 'unsaved' : 'exit')
                  }
                >
                  {exitLabel}
                </Button>
                {nextCandidate && candidates.length > 1 && (
                  <Button
                    variant='dark'
                    size='large'
                    onClick={() =>
                      selectCandidate((candidateIndex + 1) % candidates.length)
                    }
                  >
                    <AvatarPortrait
                      size='small'
                      className={styles.nextAvatar}
                    />
                    {nextCandidate.label} 질문 작성하기
                  </Button>
                )}
              </>
            }
          />
        </div>
      )}
      <Dialog
        isOpen={dialog === 'exit'}
        closedby='closerequest'
        onCancel={() => setDialog(null)}
      >
        <Dialog.Header className={styles.centeredText}>
          작성한 질문은 저장돼요
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {finishDescription}
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            onClick={() => setDialog(null)}
          >
            계속 작성하기
          </Button>
          <Button variant='dark' size='large' display='block' onClick={exit}>
            {exitLabel}
          </Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog
        isOpen={dialog === 'unsaved'}
        closedby='closerequest'
        onCancel={() => setDialog(null)}
      >
        <Dialog.Header className={styles.centeredText}>
          작성 중인 질문이 있어요
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          지금 나가면 저장하지 않은 내용이 사라져요
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            onClick={() => setDialog(null)}
          >
            취소
          </Button>
          <Button variant='danger' size='large' display='block' onClick={exit}>
            나가기
          </Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog
        isOpen={dialog === 'soon'}
        closedby='closerequest'
        onCancel={() => setDialog(null)}
      >
        <Dialog.Header className={styles.centeredText}>
          곧 면접이 시작돼요
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {missingCandidate?.label} 질문을 작성하고 나가주세요.
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            onClick={() =>
              hasUnsavedQuestion() ? setDialog('unsaved') : exit()
            }
          >
            {exitLabel}
          </Button>
          <Button
            variant='dark'
            size='large'
            display='block'
            onClick={() => {
              selectCandidate(
                Math.max(
                  0,
                  candidates.findIndex(({ id }) => id === missingCandidate?.id),
                ),
              );
              setDialog(null);
            }}
          >
            {missingCandidate?.label} 질문 작성하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </div>
  );
}
