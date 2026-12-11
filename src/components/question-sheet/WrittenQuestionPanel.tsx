import { type ReactNode, useId } from 'react';
import { AddButton } from '@/components/common/AddButton';
import type {
  QuestionDraft,
  QuestionPatch,
} from '@/types/question-sheet/questionDraft';
import { maxQuestions } from '@/utils/question-sheet/questionDraft';
import { QuestionEditor } from './QuestionCard';
import * as panel from './QuestionPanel.css';
import * as styles from './WrittenQuestionPanel.css';

type WrittenQuestion = Omit<QuestionDraft, 'answerGuide'> & {
  answerGuide?: string;
};

/** 면접자 한 명에게 쓴 2부 질문. 질문 의도와 모범 답변 방향을 함께 보여준다. */
export function WrittenQuestionPanel({
  questions,
  candidateLabel,
  draft,
  saving,
  failed,
  completed,
  total,
  onStart,
  onChange,
  onSave,
  footer,
}: {
  questions: readonly WrittenQuestion[];
  candidateLabel: string;
  draft?: QuestionDraft;
  saving: boolean;
  failed: boolean;
  completed: number;
  total: number;
  onStart: () => void;
  onChange: (patch: QuestionPatch) => void;
  onSave: () => void;
  footer: ReactNode;
}) {
  const headingId = useId();

  const atLimit = questions.length >= maxQuestions;
  return (
    <section className={panel.panel} aria-labelledby={headingId}>
      <div className={panel.header}>
        <h2 id={headingId} className={panel.heading}>
          {candidateLabel}에게 물어볼 질문
          {questions.length ? ` ${questions.length}개` : '을 작성해주세요'}
        </h2>
        <span className={panel.count}>
          {completed}/{total}명 완료
        </span>
      </div>
      <p className={panel.helper}>
        면접자마다 질문을 {maxQuestions}개까지 추가할 수 있어요. 저장한 질문은
        수정할 수 없어요.
      </p>
      <div
        className={panel.scrollArea}
        data-empty={!questions.length && !draft}
      >
        {(questions.length > 0 || draft) && (
          <ol className={panel.list} inert={saving} aria-busy={saving}>
            {questions.map((question, index) => (
              <li key={question.id} className={styles.item}>
                <p className={styles.question}>
                  <span className={styles.number}>{index + 1}</span>
                  {question.text}
                </p>
                {(question.intent.trim() || question.answerGuide?.trim()) && (
                  <dl className={styles.details}>
                    {question.intent.trim() && (
                      <div className={styles.detail}>
                        <dt className={styles.detailLabel}>질문 의도</dt>
                        <dd className={styles.detailText}>{question.intent}</dd>
                      </div>
                    )}
                    {question.answerGuide?.trim() && (
                      <div className={styles.detail}>
                        <dt className={styles.detailLabel}>모범 답변 방향</dt>
                        <dd className={styles.detailText}>
                          {question.answerGuide}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
              </li>
            ))}
            {draft && !atLimit && (
              <QuestionEditor
                key={draft.id}
                question={draft}
                number={questions.length + 1}
                onChange={onChange}
                onSave={onSave}
              />
            )}
          </ol>
        )}
        {saving && <p role='status'>질문을 저장하고 있어요.</p>}
        {failed && (
          <p role='alert'>
            {atLimit
              ? '이미 질문이 가득 차서 추가하지 못했어요.'
              : '질문을 저장하지 못했어요. 다시 저장해 주세요.'}
          </p>
        )}
        {(!draft || atLimit) && (
          <AddButton
            onClick={onStart}
            limited={atLimit}
            description={`질문 ${maxQuestions}개를 모두 작성했어요.`}
          >
            질문 추가
          </AddButton>
        )}
      </div>
      {footer}
    </section>
  );
}
