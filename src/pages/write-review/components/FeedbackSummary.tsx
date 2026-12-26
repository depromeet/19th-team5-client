import { useStore } from 'zustand';
import { Avatar } from '@/components/common/Avatar';
import { Tag } from '@/components/common/Tag';
import * as styles from '@/components/review/ReviewLayout.css';
import type { FeedbackStore } from '@/stores/feedbackStore';
import type { InterviewFeedback } from '@/types/review';
import { formatCountdown, toDurationString } from '@/utils/formatTime';
import * as feedbackStyles from '../FeedbackPage.css';

export function FeedbackSummary({
  sheet,
  store,
  completeCount,
}: {
  sheet: InterviewFeedback;
  store: FeedbackStore;
  completeCount: number;
}) {
  const { interviewer, interviewees } = sheet;
  const memoCount = interviewees.reduce(
    (count, { memos }) => count + memos.length,
    0,
  );
  const withMemos = interviewees.filter(({ memos }) => memos.length > 0);
  return (
    <>
      <section className={styles.card} aria-label='평가 정보'>
        <div className={styles.inline}>
          <Avatar imageUrl={interviewer.imageUrl} />
          <div className={feedbackStyles.profile}>
            <p className={styles.cardTitle}>
              면접관{interviewer.nickname && ` · ${interviewer.nickname}`}
            </p>
            {sheet.scheduleLabel && (
              <p className={styles.note}>{sheet.scheduleLabel}</p>
            )}
          </div>
        </div>
        <hr className={styles.divider} />
        <FeedbackCountdown store={store} />
        <div className={styles.row}>
          <span className={styles.note}>평가 완료</span>
          <strong className={feedbackStyles.count}>
            {completeCount} / {interviewees.length}명
          </strong>
        </div>
      </section>
      <section className={styles.card} aria-labelledby='feedback-memo-title'>
        <div className={styles.row}>
          <h2 id='feedback-memo-title' className={styles.cardTitle}>
            내 메모
          </h2>
          <Tag tone='gray'>{memoCount}개</Tag>
        </div>
        {memoCount === 0 ? (
          <p className={styles.note}>면접 중에 남긴 메모가 없어요.</p>
        ) : (
          <div className={feedbackStyles.memoList}>
            {withMemos.map(({ id, nickname, memos }) => (
              <section
                key={id}
                className={styles.stack}
                aria-label={`${nickname} 메모`}
              >
                {/* 면접자가 여러 명이면 누구에게 남긴 메모인지 구분한다. */}
                {interviewees.length > 1 && (
                  <h3 className={feedbackStyles.memoOwner}>{nickname}</h3>
                )}
                {memos.map(({ id: memoId, tag, title, body }) => (
                  <article key={memoId} className={feedbackStyles.memo}>
                    <header className={styles.inline}>
                      <Tag tone='outline'>{tag}</Tag>
                      <span className={styles.note}>{title}</span>
                    </header>
                    <p className={feedbackStyles.memoText}>{body}</p>
                  </article>
                ))}
              </section>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function FeedbackCountdown({ store }: { store: FeedbackStore }) {
  const seconds = useStore(store, (state) => state.seconds);
  return (
    <div className={styles.row}>
      <span className={styles.note}>남은 시간</span>
      <div
        role='timer'
        aria-label='피드백 마감까지 남은 시간'
        className={feedbackStyles.deadline}
      >
        <span aria-hidden>●</span> 마감{' '}
        <time dateTime={toDurationString(seconds)}>
          {formatCountdown(seconds)}
        </time>
      </div>
    </div>
  );
}
