import { IconCheckmarkCircleFill } from '@karrotmarket/react-monochrome-icon';
import type { ComponentPropsWithRef } from 'react';
import * as styles from './Toast.css';

export type ToastProps = ComponentPropsWithRef<'p'> & {
  /** 넘기면 문구 앞에 완료 표시를 붙인다. 예) 임시 저장 되었습니다. */
  showsCheck?: boolean;
};

/**
 * 잠깐 띄우는 한 줄 안내. 모습만 담당하며 위치·노출 시간·쌓임은 쓰는 쪽이 정한다.
 * 상황에 맞게 role='status' 또는 role='alert'를 넘긴다.
 */
export function Toast({
  showsCheck,
  className,
  children,
  ...props
}: ToastProps) {
  return (
    <p
      className={[styles.toast, className].filter(Boolean).join(' ')}
      {...props}
    >
      {showsCheck && (
        <IconCheckmarkCircleFill
          className={styles.check}
          size={24}
          aria-hidden='true'
        />
      )}
      {children}
    </p>
  );
}
