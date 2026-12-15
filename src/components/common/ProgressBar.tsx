import type { ComponentPropsWithRef } from 'react';
import * as styles from './ProgressBar.css';

export type ProgressBarProps = Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'children'
> & {
  /** 0 이상 max 이하. 범위를 벗어나면 잘라낸다. */
  value: number;
  max?: number;
};

export const ProgressBar = ({
  value,
  max = 100,
  className,
  ...props
}: ProgressBarProps) => {
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? (clamped / max) * 100 : 0;

  return (
    <div
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      className={[styles.track, className].filter(Boolean).join(' ')}
      {...props}
    >
      <div className={styles.fill} style={{ width: `${percent}%` }} />
    </div>
  );
};
