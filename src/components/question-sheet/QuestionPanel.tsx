import { type ReactNode, useId, useState } from 'react';
import { AddButton } from '@/components/common/AddButton';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { useCandidateQuestions } from '@/hooks/question-sheet/useCandidateQuestions';
import { useQuestionSheetStore } from '@/stores/question-sheet/questionSheetStore';
import type {
  QuestionDraft,
  QuestionPatch,
} from '@/types/question-sheet/questionDraft';
import {
  isBlankQuestion,
  maxQuestions,
} from '@/utils/question-sheet/questionDraft';
import { QuestionCard, type QuestionSelection } from './QuestionCard';
import * as styles from './QuestionPanel.css';

type QuestionPanelProps = {
  interviewId: string;
  candidateId: string;
  candidateLabel: string;
  closesAt: number;
  completedCount: number;
  candidateCount: number;
  selection: QuestionSelection;
  onSelect: (selection: QuestionSelection) => void;
  footer: ReactNode;
};

export function QuestionPanel({
  interviewId,
  candidateId,
  candidateLabel,
  closesAt,
  completedCount,
  candidateCount,
  selection,
  onSelect,
  footer,
}: QuestionPanelProps) {
  const questions = useCandidateQuestions(interviewId, candidateId);
  const addQuestion = useQuestionSheetStore((state) => state.addQuestion);
  const updateQuestion = useQuestionSheetStore((state) => state.updateQuestion);
  const removeQuestion = useQuestionSheetStore((state) => state.removeQuestion);
  return (
    <QuestionPanelContent
      candidateLabel={candidateLabel}
      closesAt={closesAt}
      completedCount={completedCount}
      candidateCount={candidateCount}
      selection={selection}
      onSelect={onSelect}
      footer={footer}
      questions={questions}
      onAdd={() => addQuestion(interviewId, candidateId)}
      onChange={(id, patch) =>
        updateQuestion(interviewId, candidateId, id, patch)
      }
      onRemove={(id) => removeQuestion(interviewId, candidateId, id)}
      onSave={() => onSelect(null)}
    />
  );
}

type ContentProps = Omit<QuestionPanelProps, 'interviewId' | 'candidateId'> & {
  questions: readonly QuestionDraft[];
  onAdd: () => string | null | undefined;
  onChange: (id: string, patch: QuestionPatch) => void;
  onRemove: (id: string) => void;
  onSave: () => void;
  requireIntent?: boolean;
  disabled?: boolean;
  saving?: boolean;
  canAdd?: boolean;
};

export function QuestionPanelContent({
  candidateLabel,
  closesAt,
  completedCount,
  candidateCount,
  selection,
  onSelect,
  footer,
  questions,
  onAdd,
  onChange,
  onRemove,
  onSave,
  requireIntent = false,
  disabled = false,
  saving = false,
  canAdd = true,
}: ContentProps) {
  const headingId = useId();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const activeQuestion = questions.find(({ id }) => id === selection?.id);
  const isEmpty = questions.length === 0;

  function add() {
    if (disabled || !canAdd || Date.now() >= closesAt) return;
    if (activeQuestion && isBlankQuestion(activeQuestion)) return;
    const id = onAdd();
    if (id) onSelect({ id, mode: 'editing' });
  }
  function remove() {
    if (!deletingId || disabled || Date.now() >= closesAt) return;
    onRemove(deletingId);
    if (selection?.id === deletingId) onSelect(null);
    setDeletingId(null);
  }
  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.heading}>
          {candidateLabel}에게 물어볼 질문을 작성해주세요
        </h2>
        <span className={styles.count}>
          {completedCount}/{candidateCount}명 완료
        </span>
      </div>
      <p className={styles.helper}>
        면접에 참여하는 모든 면접자에게 질문을 작성해주세요.
      </p>
      <div className={styles.scrollArea} data-empty={isEmpty}>
        <ol
          className={styles.list}
          aria-label={`작성한 질문 ${questions.length} / ${maxQuestions}`}
        >
          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              number={index + 1}
              question={question}
              mode={
                selection?.id === question.id ? selection.mode : 'collapsed'
              }
              onToggle={() =>
                onSelect(
                  selection?.id === question.id
                    ? null
                    : { id: question.id, mode: 'expanded' },
                )
              }
              onEdit={() => onSelect({ id: question.id, mode: 'editing' })}
              onSave={onSave}
              requireIntent={requireIntent}
              disabled={disabled}
              saving={saving}
              onChange={(patch) => {
                if (!disabled && Date.now() < closesAt)
                  onChange(question.id, patch);
              }}
              onRemove={() => setDeletingId(question.id)}
            />
          ))}
        </ol>
        <AddButton
          aria-label={
            isEmpty ? '+ 서류를 읽으며 질문 만들기' : '+ 질문 추가하기'
          }
          disabled={disabled || !canAdd}
          limited={questions.length >= maxQuestions}
          description={`질문은 ${maxQuestions}개까지 만들 수 있어요.`}
          onClick={add}
        >
          질문 추가
        </AddButton>
      </div>
      <div className={styles.footer}>{footer}</div>
      <Dialog
        isOpen={deletingId !== null}
        onCancel={() => setDeletingId(null)}
        closedby='closerequest'
      >
        <Dialog.Header className={styles.centered}>
          질문을 삭제할까요?
        </Dialog.Header>
        <Dialog.Description className={styles.centered}>
          삭제한 질문은 되돌릴 수 없어요.
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            onClick={() => setDeletingId(null)}
          >
            취소
          </Button>
          <Button
            variant='danger'
            size='large'
            display='block'
            disabled={disabled}
            onClick={remove}
          >
            삭제하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </section>
  );
}
