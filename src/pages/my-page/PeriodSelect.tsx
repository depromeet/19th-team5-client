import { minute } from '@/utils/reservation';
import * as styles from './MyPage.css';

export function PeriodSelect({
  months,
  onChange,
  maxMonths,
}: {
  months: number;
  maxMonths?: 12;
  onChange: (months: number) => void;
}) {
  return (
    <select
      className={styles.select}
      aria-label='조회 기간'
      value={months}
      onChange={(event) => onChange(Number(event.currentTarget.value))}
    >
      <option value={1}>최근 1개월</option>
      <option value={3}>최근 3개월</option>
      <option value={6}>최근 6개월</option>
      {maxMonths ? (
        <option value={maxMonths}>최근 {maxMonths}개월</option>
      ) : (
        <option value={0}>전체 기간</option>
      )}
    </select>
  );
}

export function periodStart(now: number, months: number) {
  if (!months) return 0;
  const offset = 9 * 60 * minute;
  const date = new Date(now + offset);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - months);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return Number(date) - offset;
}
