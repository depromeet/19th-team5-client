import {
  IconReviewDelivery,
  IconReviewExample,
  IconReviewImprovement,
} from '@/assets/icons';
import { Tag } from '@/components/common/Tag';
import * as card from './FeatureCard.css';
import * as styles from './FeedbackIllustration.css';

const keywords = [
  { label: '구체적인 사례', Icon: IconReviewExample, positive: true, count: 2 },
  { label: '명확한 전달', Icon: IconReviewDelivery, positive: true, count: 2 },
  {
    label: '근거가 부족해요',
    Icon: IconReviewImprovement,
    positive: false,
    count: 1,
  },
];

export function FeedbackIllustration({ label }: { label: string }) {
  return (
    <div className={card.frame} role='img' aria-label={label}>
      <div className={card.doubleScene} aria-hidden='true'>
        <p className={styles.title}>면접 결과</p>
        <div className={styles.keywords}>
          {keywords.map(({ label, Icon, positive, count }, index) => (
            <div key={label} className={styles.keywordMotion[index]}>
              <Tag
                className={styles.keywordTag}
                tone={positive ? 'good' : 'bad'}
              >
                {positive ? '좋았던 점' : '아쉬운 점'}
              </Tag>
              <span className={positive ? styles.iconBox : styles.iconBoxWeak}>
                <Icon />
              </span>
              <p className={styles.keywordName}>{label}</p>
              <p className={styles.keywordNote}>
                면접관 {count}명이 체크했어요
              </p>
            </div>
          ))}
          {styles.dividerMotion.map((divider) => (
            <span key={divider} className={divider} />
          ))}
        </div>
        <div className={styles.comment}>
          <p className={styles.commentLabel}>면접관 1의 한 줄 평</p>
          <p className={styles.commentText}>
            사례가 구체적이라 설득력 있었어요. 결론을 먼저 말하면 더 좋아요.
          </p>
        </div>
      </div>
    </div>
  );
}
