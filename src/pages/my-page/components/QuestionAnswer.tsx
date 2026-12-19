import * as styles from '../MyPage.css';
import * as s from './QuestionAnswer.css';

export function QuestionAnswer({
  intent,
  answerGuide,
}: {
  intent: string;
  answerGuide?: string | null;
}) {
  return (
    <div className={styles.answer}>
      {intent && (
        <div className={styles.notice}>
          <strong>질문 의도</strong>
          <p>{intent}</p>
        </div>
      )}
      {answerGuide && (
        <div className={s.guide}>
          <strong>모범 답변 방향</strong>
          <p>{answerGuide}</p>
        </div>
      )}
    </div>
  );
}
