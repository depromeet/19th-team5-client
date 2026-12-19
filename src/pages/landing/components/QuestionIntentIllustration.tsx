import { ProgressBar } from '@/components/common/ProgressBar';
import { Tag } from '@/components/common/Tag';
import * as card from './FeatureCard.css';
import * as styles from './QuestionIntentIllustration.css';

export function QuestionIntentIllustration({ label }: { label: string }) {
  return (
    <div className={card.frame} role='img' aria-label={label}>
      <div className={card.scene} aria-hidden='true'>
        <p className={card.question}>
          <Tag className={card.questionTag}>Q2</Tag>
          최근에 크게 의견이 달랐던 적이 있나요?
        </p>
        <div className={styles.guide}>
          <p className={styles.guideLabel}>질문 의도</p>
          <p className={styles.guideText}>
            갈등 상황에서 상대 입장을 고려하는지 보고 싶어요
          </p>
          <p className={styles.guideLabel}>모범 답변 방향</p>
          <p className={styles.guideText}>
            결론을 먼저 이야기 하고 상황을 이야기한 후 배운 점으로 마무리해요
          </p>
        </div>
        <div className={styles.player}>
          <span className={styles.stopButton} />
          <ProgressBar className={styles.progress} value={260} max={760} />
          <span className={styles.time}>4:20 / 12:40</span>
          <span className={styles.remove}>녹음 삭제</span>
        </div>
      </div>
    </div>
  );
}
