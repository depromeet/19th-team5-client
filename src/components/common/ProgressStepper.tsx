import type { ComponentPropsWithRef } from 'react';
import { visuallyHidden } from '@/styles/a11y.css';
import * as styles from './ProgressStepper.css';

export type ProgressStepperProps = Omit<
  ComponentPropsWithRef<'div'>,
  'children'
> & {
  /** 전체 단계 수 */
  total: number;
  /** 현재 단계. 0부터 센다. */
  current: number;
};

export const ProgressStepper = ({
  total,
  current,
  className,
  ...props
}: ProgressStepperProps) => (
  <div
    className={[styles.root, className].filter(Boolean).join(' ')}
    {...props}
  >
    {Array.from({ length: total }, (_, index) => (
      <span
        // 단계는 순서만 있고 다른 식별자가 없다.
        // biome-ignore lint/suspicious/noArrayIndexKey: 고정된 순서의 장식 요소
        key={index}
        aria-hidden='true'
        className={styles.step({ current: index === current })}
      />
    ))}
    <span className={visuallyHidden}>
      {total}단계 중 {current + 1}단계
    </span>
  </div>
);
