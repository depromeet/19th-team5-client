import { Chip } from '@/components/common/Chip';
import * as pageStyles from '../HomePage.css';
import * as styles from './DebriefIllustration.css';

const answerLineWidths = ['100%', '89%', '71%'];

export function DebriefIllustration({ label }: { label: string }) {
  return (
    <div className={styles.frame} role='img' aria-label={label}>
      <div className={styles.scene} aria-hidden='true' inert>
        <div className={styles.card}>
          <p className={styles.question}>
            Q1
            <span className={pageStyles.divider} />
            공통 질문
          </p>
          <p className={styles.questionText}>간단하게 자기소개 부탁드려요</p>
          <p className={styles.keywordLabel}>받은 키워드</p>
          <div className={styles.keywords}>
            <Chip className={`${styles.keyword} ${styles.receivedKeyword}`}>
              구체적인 사례 ×2
            </Chip>
            <Chip className={`${styles.keyword} ${styles.otherKeyword}`}>
              결론이 늦어요
            </Chip>
          </div>
          <div className={styles.answer}>
            <p className={styles.answerLabel}>내 답변</p>
            {answerLineWidths.map((width) => (
              <div
                key={width}
                className={styles.answerLine}
                style={{ width }}
              />
            ))}
          </div>
        </div>
        <div className={styles.fade} />
      </div>
    </div>
  );
}
