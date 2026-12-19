import { Glyph, type GlyphName } from '@/components/common/Glyph';
import { Tag } from '@/components/common/Tag';
import * as styles from '@/components/review/ReviewLayout.css';
import type { ReceivedKeyword } from '@/types/review';
import * as resultStyles from '../ReceivedReviewPage.css';

const keywordIcons = {
  example: 'example',
  delivery: 'delivery',
  improvement: 'insufficientEvidence',
} satisfies Record<ReceivedKeyword['icon'], GlyphName>;
export function ResultKeywords({ keywords }: { keywords: ReceivedKeyword[] }) {
  return (
    <section className={resultStyles.section}>
      <div className={resultStyles.sectionHeading}>
        <h2 className={styles.subtitle}>받은 키워드</h2>
        <p className={styles.note}>면접관이 느낀 나의 면접 키워드예요.</p>
      </div>
      <KeywordList keywords={keywords} />
    </section>
  );
}
export function KeywordList({
  keywords,
}: {
  keywords: (Omit<ReceivedKeyword, 'count'> & { count?: number })[];
}) {
  return keywords.length === 0 ? (
    <p className={styles.note}>아직 받은 키워드가 없어요.</p>
  ) : (
    <div className={resultStyles.keywords}>
      {keywords.map(({ label, positive, count, icon }) => {
        return (
          <div className={resultStyles.keyword} key={label}>
            <Tag tone={positive ? 'good' : 'bad'}>
              {positive ? '좋았던 점' : '아쉬운 점'}
            </Tag>
            <Glyph
              name={keywordIcons[icon]}
              color={positive ? 'violet' : 'neutral'}
              tile
              className={resultStyles.keywordIcon}
            />
            <div className={resultStyles.keywordCaption}>
              <strong className={styles.cardTitle}>{label}</strong>
              {count !== undefined && (
                <span className={styles.note}>
                  면접관 {count}명이 체크했어요
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
