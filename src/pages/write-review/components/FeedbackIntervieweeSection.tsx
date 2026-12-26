import { useId } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Tag } from '@/components/common/Tag';
import * as styles from '@/components/review/ReviewLayout.css';
import type {
  FeedbackDraft,
  FeedbackInterviewee,
  InterviewFeedback,
} from '@/types/review';
import * as feedbackStyles from '../FeedbackPage.css';
import type { FeedbackCheck } from '../hooks/useFeedbackEditor';
import { FeedbackFields } from './FeedbackFields';

/** 평가표의 면접자 한 명. 제출을 마치면 고칠 수 없어 잠근다. */
export function FeedbackIntervieweeSection({
  interviewee,
  draft,
  check,
  keywords,
  attempted,
  submitted,
  failed,
  disabled,
  onChange,
}: {
  interviewee: FeedbackInterviewee;
  draft: FeedbackDraft;
  check: FeedbackCheck;
  keywords: InterviewFeedback['keywords'];
  attempted: boolean;
  submitted: boolean;
  failed: boolean;
  disabled: boolean;
  onChange: (draft: FeedbackDraft) => void;
}) {
  const nameId = useId();
  // 이전에 낸 평가표는 내용을 받아 오지 않으므로 입력 칸을 두지 않는다.
  const submittedBefore = interviewee.submitted;
  return (
    <section className={feedbackStyles.interviewee} aria-labelledby={nameId}>
      <header className={styles.row}>
        <div className={styles.inline}>
          <Avatar imageUrl={interviewee.imageUrl} />
          <div>
            <h2 id={nameId} className={styles.cardTitle}>
              {interviewee.nickname}
            </h2>
            <p className={styles.note}>면접자</p>
          </div>
        </div>
        {submitted && <Tag tone='green'>제출 완료</Tag>}
      </header>
      {failed && !submitted && (
        <p role='alert' className={styles.error}>
          이 면접자의 피드백을 제출하지 못했어요. 다시 제출해 주세요.
        </p>
      )}
      {submittedBefore ? (
        <p className={styles.note}>이미 제출한 피드백이에요.</p>
      ) : (
        <FeedbackFields
          feedback={draft}
          keywords={keywords}
          disabled={disabled || submitted}
          commentError={check.commentError}
          invalidGroups={{
            strengths: attempted && !submitted && check.needsStrengths,
            improvements: attempted && !submitted && check.needsImprovements,
          }}
          onChange={onChange}
        />
      )}
    </section>
  );
}
