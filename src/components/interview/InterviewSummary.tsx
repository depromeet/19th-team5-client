import type { ReactNode } from 'react';
import * as styles from './InterviewSummary.css';

type SummaryRow = {
  label: string;
  value: ReactNode;
  tone?: 'deadline' | 'reward' | 'returned';
};

const tones = {
  deadline: styles.deadline,
  reward: styles.reward,
  returned: styles.returned,
};

/** 면접 종료·취소 화면의 안내 항목과 값을 동일한 목록으로 표시한다. */
export function InterviewSummary({ rows }: { rows: readonly SummaryRow[] }) {
  return (
    <dl className={styles.summary}>
      {rows.map(({ label, value, tone = 'reward' }) => (
        <div key={label} className={styles.row}>
          <dt>{label}</dt>
          <dd className={tones[tone]}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
