import {
  IconBellFill,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useId } from 'react';
import { Button } from '@/components/common/Button';
import { FloatingCard } from '@/components/common/FloatingCard';
import * as cardStyles from '@/components/common/FloatingCard.css';
import * as styles from './NoticeCard.css';

type NoticeCardProps = {
  time: string;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  actionInTitle?: boolean;
  onClose: () => void;
  className?: string;
};

/** 로비 우측 상단 알림 카드. Figma의 Card floating · Notification */
export function NoticeCard({
  time,
  title,
  description,
  actionLabel,
  onAction,
  actionInTitle = false,
  onClose,
  className,
}: NoticeCardProps) {
  const titleId = useId();

  return (
    <FloatingCard className={className} aria-labelledby={titleId}>
      <FloatingCard.Body>
        <div className={cardStyles.content}>
          <div className={styles.header}>
            <span className={styles.noticeIcon}>
              <IconBellFill size={20} aria-hidden='true' />
            </span>
            <p className={cardStyles.label}>알림</p>
            <time className={styles.time}>{time}</time>
            <Button
              variant='ghost'
              className={cardStyles.closeButton}
              aria-label='알림 닫기'
              onClick={onClose}
            >
              <IconXmarkLine size={16} aria-hidden='true' />
            </Button>
          </div>
          <div className={cardStyles.titleGroup}>
            <h2 id={titleId} className={cardStyles.title}>
              {actionInTitle ? (
                <button
                  type='button'
                  className={styles.titleButton}
                  aria-label={`${title} · ${actionLabel}`}
                  onClick={onAction}
                >
                  {title}
                </button>
              ) : (
                title
              )}
            </h2>
            <p className={cardStyles.description}>{description}</p>
          </div>
        </div>
      </FloatingCard.Body>
      {!actionInTitle && (
        <FloatingCard.Footer>
          <Button onClick={onAction}>{actionLabel}</Button>
        </FloatingCard.Footer>
      )}
    </FloatingCard>
  );
}
