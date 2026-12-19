import { Tag } from '@/components/common/Tag';
import * as card from './FeatureCard.css';
import * as styles from './RecordingIllustration.css';

export function RecordingIllustration({ label }: { label: string }) {
  return (
    <div className={card.frame} role='img' aria-label={label}>
      <div className={card.scene} aria-hidden='true'>
        <p className={card.question}>
          <Tag className={card.questionTag}>Q2</Tag>
          최근에 크게 의견이 달랐던 적이 있나요?
        </p>
        <div className={styles.panel}>
          <div className={styles.wave}>
            {styles.barMotion.map((motion, index) => (
              <span
                // 막대 순서와 개수는 고정이다.
                // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 장식 막대
                key={index}
                className={`${index < styles.recordedBars ? styles.barTone.recorded : styles.barTone.waiting} ${motion}`}
              />
            ))}
          </div>
          <div className={styles.recorder}>
            <span className={styles.stopButton} />
            <div>
              <p className={styles.recordingLabel}>녹음 중</p>
              <p className={styles.elapsed}>01:24</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
