import { IconCheckmarkFatLine } from '@karrotmarket/react-monochrome-icon';
import type { ComponentPropsWithRef } from 'react';
import * as styles from './HudToast.css';

type HudToastProps = ComponentPropsWithRef<'p'> & {
  /** 넘기면 문구 앞에 완료 표시를 붙인다. 예) 자동으로 앉았어요 */
  showsCheck?: boolean;
};

/** 면접방 HUD에 잠깐 뜨는 안내. 위쪽 가운데 카드 자리에 뜬다. */
export function HudToast({
  showsCheck,
  className,
  children,
  ...props
}: HudToastProps) {
  return (
    <p
      className={[styles.toast, className].filter(Boolean).join(' ')}
      {...props}
    >
      {showsCheck && (
        <span className={styles.check} aria-hidden='true'>
          <IconCheckmarkFatLine size={12} />
        </span>
      )}
      {children}
    </p>
  );
}
