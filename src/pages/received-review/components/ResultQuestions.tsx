import type { InterviewResult } from '@/apis/reviewApi';
import * as styles from '@/components/review/ReviewLayout.css';
import * as resultStyles from '../ReceivedReviewPage.css';

/**
 * 면접 중 실시간으로 받은 질문(출제 순).
 * 서버가 질문 의도·모범 답변 방향과 답변 녹음을 주지 않아 질문 문구만 보여 준다.
 */
export function ResultQuestions({
  questions,
}: Pick<InterviewResult, 'questions'>) {
  return (
    <section className={resultStyles.questions}>
      <h2 className={resultStyles.sectionTitle}>내가 받은 질문</h2>
      {questions.length === 0 ? (
        <p className={styles.note}>표시할 질문이 없어요.</p>
      ) : (
        <ol className={resultStyles.questionList}>
          {questions.map(({ questionId, text }, i) => (
            <li key={questionId} className={resultStyles.questionItem}>
              Q{i + 1}. {text}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
