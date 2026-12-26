import {
  IconChevronDownLine,
  IconPencilLine,
  IconTrashcanLine,
} from '@karrotmarket/react-monochrome-icon';
import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/common/Button';
import { TextArea } from '@/components/common/TextArea';
import * as fieldStyles from '@/components/common/TextField.css';
import type {
  QuestionDraft,
  QuestionPatch,
} from '@/types/question-sheet/questionDraft';
import {
  answerGuideMaxLength,
  hasControlCharacter,
  intentMaxLength,
  isFinishedQuestion,
  isMemberQuestionValid,
  questionMaxLength,
} from '@/utils/question-sheet/questionDraft';
import * as styles from './QuestionPanel.css';

export type QuestionSelection = {
  id: string;
  mode: 'editing' | 'expanded';
} | null;

type Props = {
  question: QuestionDraft;
  number: number;
  mode: 'collapsed' | 'editing' | 'expanded';
  onToggle: () => void;
  onEdit: () => void;
  onSave: () => void;
  onChange: (patch: QuestionPatch) => void;
  onRemove: () => void;
  requireIntent?: boolean;
  disabled?: boolean;
  saving?: boolean;
};

export function QuestionEditor({
  question,
  number,
  onSave,
  onChange,
  requireIntent = false,
  disabled = false,
  saving = false,
}: Pick<
  Props,
  | 'question'
  | 'number'
  | 'onSave'
  | 'onChange'
  | 'requireIntent'
  | 'disabled'
  | 'saving'
>) {
  const invalidText = requireIntent && hasControlCharacter(question.text);
  const invalidIntent = requireIntent && hasControlCharacter(question.intent);
  const invalidAnswer =
    requireIntent && hasControlCharacter(question.answerGuide, true);
  const textError =
    invalidText || (requireIntent && question.text.length > questionMaxLength);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  return (
    <li className={styles.expanded}>
      <div className={styles.editorHeader}>
        <span className={styles.number}>{number}</span>
        <Button
          variant='dark'
          size='small'
          disabled={
            disabled ||
            saving ||
            !(requireIntent
              ? isMemberQuestionValid(question)
              : isFinishedQuestion(question))
          }
          onClick={onSave}
        >
          저장
        </Button>
      </div>
      <label htmlFor={inputId} className={styles.fieldLabel}>
        질문{' '}
        <span className={styles.requiredMark} aria-hidden='true'>
          *
        </span>
      </label>
      <div
        className={styles.questionField}
        data-invalid={textError || undefined}
        data-disabled={disabled || undefined}
      >
        <div className={fieldStyles.box}>
          <input
            ref={inputRef}
            id={inputId}
            className={fieldStyles.input}
            value={question.text}
            placeholder='예) 인터뷰 방식은 어떻게 진행했나요? 그 결과는요?'
            aria-describedby={`${inputId}-hint`}
            required
            disabled={disabled}
            aria-invalid={textError || undefined}
            onChange={(event) => onChange({ text: event.target.value })}
          />
          <span className={fieldStyles.count}>
            {question.text.length}
            {requireIntent ? ` / ${questionMaxLength}` : '자'}
          </span>
        </div>
        <p id={`${inputId}-hint`} className={styles.questionHint}>
          {invalidText
            ? '탭과 줄바꿈 없이 한 줄로 작성해 주세요'
            : textError
              ? '200자 이내로 줄여 주세요'
              : '면접자 질문카드에 그대로 보여요'}
        </p>
      </div>
      <TextArea
        className={styles.field}
        label={
          <>
            질문 의도{' '}
            <span className={styles.requiredMark} aria-hidden='true'>
              *
            </span>
          </>
        }
        disabled={disabled}
        aria-required={requireIntent || undefined}
        error={invalidIntent}
        value={question.intent}
        rows={1}
        maxLength={intentMaxLength}
        placeholder='예) 가설이 틀렸을 때의 대처를 보고 싶어요'
        helperText={
          invalidIntent
            ? '질문 의도는 탭과 줄바꿈 없이 한 줄로 작성해 주세요'
            : question.intent.length > intentMaxLength
              ? '50자 이내로 줄여 주세요'
              : '질문으로 무엇을 확인하고 싶은지 적어주세요'
        }
        onChange={(event) => onChange({ intent: event.target.value })}
      />
      <TextArea
        className={styles.field}
        label='모범답변 (선택)'
        disabled={disabled}
        error={invalidAnswer}
        value={question.answerGuide}
        rows={1}
        maxLength={answerGuideMaxLength}
        placeholder='예) 원인 분석 → 다음 실험 설계 순서로 말하면 좋아요'
        helperText={
          invalidAnswer
            ? '탭 등 제어 문자를 제거해 주세요'
            : question.answerGuide.length > answerGuideMaxLength
              ? '100자 이내로 줄여 주세요'
              : undefined
        }
        onChange={(event) => onChange({ answerGuide: event.target.value })}
      />
    </li>
  );
}

/** 입력 → 저장된 요약 → 상세 보기 → 수정 상태를 같은 카드에서 보여준다. */
export function QuestionCard(props: Props) {
  if (props.mode === 'editing') return <QuestionEditor {...props} />;
  const { question, number, mode, onToggle, onEdit, onRemove } = props;
  return (
    <li className={styles.collapsed}>
      <div className={styles.row}>
        <span className={styles.number}>{number}</span>
        <button
          className={styles.expandButton}
          type='button'
          aria-expanded={mode === 'expanded'}
          onClick={onToggle}
        >
          <span>{question.text || '질문을 입력해 주세요'}</span>
          {mode === 'collapsed' && (
            <IconChevronDownLine size={16} aria-hidden='true' />
          )}
        </button>
        {mode === 'expanded' && (
          <div className={styles.actions}>
            <button
              type='button'
              className={styles.iconButton}
              aria-label={`${number}번 질문 수정`}
              disabled={props.disabled}
              onClick={onEdit}
            >
              <IconPencilLine size={16} />
            </button>
            <button
              type='button'
              className={styles.deleteButton}
              aria-label={`${number}번 질문 삭제`}
              disabled={props.disabled}
              onClick={onRemove}
            >
              <IconTrashcanLine size={16} />
            </button>
          </div>
        )}
      </div>
      {mode === 'expanded' ? (
        <dl className={styles.details}>
          <dt>질문 의도</dt>
          <dd>{question.intent || '아직 작성하지 않았어요'}</dd>
          <dt>모범 답변 방향</dt>
          <dd>{question.answerGuide || '아직 작성하지 않았어요'}</dd>
        </dl>
      ) : (
        <div className={styles.tags}>
          <span data-complete={!!question.intent.trim()}>
            의도 {question.intent.trim() ? '작성 완료' : '미작성'}
          </span>
          <span data-complete={!!question.answerGuide.trim()}>
            답변 방향 {question.answerGuide.trim() ? '작성 완료' : '미작성'}
          </span>
        </div>
      )}
    </li>
  );
}
