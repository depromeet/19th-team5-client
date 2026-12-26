import { useId } from 'react';
import { Checkbox } from '@/components/common/Checkbox';
import { TextArea } from '@/components/common/TextArea';
import * as styles from '@/components/review/ReviewLayout.css';
import type {
  FeedbackDraft,
  InterviewFeedback,
  KeywordGroup,
} from '@/types/review';
import { commentLimit } from '@/utils/feedbackComment';
import { toggleFeedbackKeyword } from '@/utils/feedbackDraft';
import * as feedbackStyles from '../FeedbackPage.css';

const groups = [
  {
    field: 'strengths',
    title: '좋았던 점',
    description: '상대에게 도움이 된 점을 1개 이상 골라주세요.',
  },
  {
    field: 'improvements',
    title: '아쉬운 점',
    description: '다음 연습에서 바꿔보면 좋을 점을 골라주세요.',
  },
] as const;

/** 면접자 한 명의 키워드와 한 줄 평 입력. 한 화면에 여러 명을 두어도 id가 겹치지 않는다. */
export function FeedbackFields({
  feedback,
  invalidGroups,
  keywords,
  disabled,
  commentError,
  onChange,
}: {
  feedback: FeedbackDraft;
  keywords: InterviewFeedback['keywords'];
  disabled: boolean;
  invalidGroups: Record<KeywordGroup, boolean>;
  commentError?: string;
  onChange: (feedback: FeedbackDraft) => void;
}) {
  const id = useId();
  const commentId = `${id}-comment`;
  return (
    <div className={feedbackStyles.fields}>
      {groups.map(({ field, title, description }) => {
        const selected = feedback[field];
        const missing = invalidGroups[field];
        const headingId = `${id}-${field}`;
        const errorId = `${headingId}-error`;
        return (
          <section
            className={styles.stack}
            key={field}
            aria-labelledby={headingId}
          >
            <h3 id={headingId} className={styles.subtitle}>
              {title} <span className={feedbackStyles.required}>*</span>
            </h3>
            <p className={styles.note}>{description}</p>
            <div className={feedbackStyles.chips}>
              {keywords[field].map((option) => (
                <Checkbox
                  key={option.value}
                  variant='chip'
                  checked={selected.includes(option.value)}
                  disabled={disabled}
                  aria-invalid={missing || undefined}
                  aria-describedby={missing ? errorId : undefined}
                  onChange={() =>
                    onChange({
                      ...feedback,
                      [field]: toggleFeedbackKeyword(
                        selected,
                        option,
                        keywords[field],
                      ),
                    })
                  }
                >
                  {option.label}
                </Checkbox>
              ))}
            </div>
            {missing && (
              <p id={errorId} role='alert' className={styles.error}>
                {selected.length === 0
                  ? '1개 이상 선택해주세요.'
                  : '선택한 키워드를 다시 확인해주세요.'}
              </p>
            )}
          </section>
        );
      })}
      <section className={styles.stack}>
        <h3 className={styles.subtitle}>
          <label htmlFor={commentId}>한 줄 평 (선택)</label>
        </h3>
        <p className={styles.note} id={`${commentId}-description`}>
          면접자에게 전하고 싶은 말을 짧게 남겨요.
        </p>
        <TextArea
          id={commentId}
          aria-describedby={`${commentId}-description`}
          className={feedbackStyles.comment}
          value={feedback.comment}
          error={!!commentError}
          helperText={commentError}
          placeholder='면접자에게 전하고 싶은 말을 짧게 남겨 주세요'
          maxLength={commentLimit}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...feedback, comment: event.target.value })
          }
        />
      </section>
    </div>
  );
}
