import type { ComponentPropsWithRef, ReactNode } from 'react';
import * as styles from './FloatingButton.css';

export type FloatingButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children'
> & {
  /** 배경 그라데이션. primary는 예약된 면접, interviewer·interviewee는 대기실 서류 */
  tone: keyof typeof styles.tone;
  /** 가운데 아이콘. 48px로 넘긴다. */
  icon: ReactNode;
  /**
   * 오른쪽 위 빨간 배지. true면 점, 문자열이면 글자를 담는다.
   * 화면 낭독기는 배지를 읽지 않으므로 뜻은 aria-label에 담는다.
   */
  badge?: boolean | string;
  'aria-label': string;
};

/** 화면 우측 하단의 접힌 버튼. 누르면 FloatingCard로 펼치고, 카드를 닫으면 다시 나타난다. */
export function FloatingButton({
  tone,
  icon,
  badge,
  type = 'button',
  className,
  ...props
}: FloatingButtonProps) {
  return (
    <button
      type={type}
      className={[styles.button, styles.tone[tone], className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <span className={styles.face}>
        {icon}
        {typeof badge === 'string' && badge ? (
          <span className={styles.label} aria-hidden='true'>
            {badge}
          </span>
        ) : (
          badge && <span className={styles.dot} aria-hidden='true' />
        )}
      </span>
    </button>
  );
}
