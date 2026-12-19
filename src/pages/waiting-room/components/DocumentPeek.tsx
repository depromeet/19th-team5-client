import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/common/Button';
import {
  FloatingButton,
  type FloatingButtonProps,
} from '@/components/common/FloatingButton';
import { FloatingCard } from '@/components/common/FloatingCard';
import * as cardStyles from '@/components/common/FloatingCard.css';
import { IconButton } from '@/components/common/IconButton';
import * as styles from './DocumentPeek.css';

type DocumentPeekProps = {
  /** 접힌 버튼의 배경 */
  tone: FloatingButtonProps['tone'];
  /** 접힌 버튼의 아이콘. 48px로 넘긴다. */
  icon: ReactNode;
  headerIcon: ReactNode;
  /** 카드 머리의 이름. 접힌 버튼의 이름으로도 쓴다. 예) 내 자소서 */
  label: string;
  title: string;
  description: string;
  detailLabel?: string;
  /** 카드 가운데 미리보기 */
  preview: ReactNode;
  /** 자세히 보기를 누르면 부른다. */
  onOpenDetail: () => void;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  className?: string;
};

/**
 * 대기실 우측 하단에 접혀 있는 서류 버튼. 버튼을 누르면 요약 카드로 펼치고, 카드를 닫으면 버튼으로 돌아간다.
 * 자세히 보기로 읽기 전용 전체 화면을 연다. 한 번도 펼치지 않았으면 버튼에 빨간 점을 띄운다.
 */
export function DocumentPeek({
  tone,
  icon,
  headerIcon,
  label,
  title,
  description,
  detailLabel = '자세히 보기',
  preview,
  onOpenDetail,
  defaultExpanded = false,
  onExpandedChange,
  className,
}: DocumentPeekProps) {
  const cardId = useId();
  const titleId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const detailButtonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [hasExpanded, setHasExpanded] = useState(defaultExpanded);
  // 펼치거나 접은 뒤 포커스를 옮길 곳
  const focusTarget = useRef<'card' | 'toggle' | null>(null);

  useEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = null;
    if (target === 'card' && isExpanded) detailButtonRef.current?.focus();
    if (target === 'toggle' && !isExpanded) toggleRef.current?.focus();
  }, [isExpanded]);

  function expand() {
    focusTarget.current = 'card';
    onExpandedChange?.(true);
    setIsExpanded(true);
    setHasExpanded(true);
  }

  function collapse() {
    // 카드 안에 있던 포커스가 사라지지 않게 버튼으로 돌려준다.
    if (cardRef.current?.contains(document.activeElement)) {
      focusTarget.current = 'toggle';
    }
    setIsExpanded(false);
    onExpandedChange?.(false);
  }

  function openDetail() {
    collapse();
    onOpenDetail();
  }

  return (
    <section
      aria-label={label}
      className={[styles.peek, className].filter(Boolean).join(' ')}
    >
      <FloatingButton
        ref={toggleRef}
        tone={tone}
        icon={icon}
        badge={!hasExpanded}
        aria-label={`${label} 펼치기${hasExpanded ? '' : ' · 확인 전'}`}
        aria-expanded={isExpanded}
        aria-controls={cardId}
        hidden={isExpanded}
        onClick={expand}
      />
      {isExpanded && (
        <FloatingCard
          ref={cardRef}
          id={cardId}
          className={styles.card}
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === 'Escape') collapse();
          }}
        >
          <FloatingCard.Body>
            <div className={cardStyles.content}>
              <div className={styles.header}>
                <span className={`${cardStyles.iconBadge} ${styles.iconBadge}`}>
                  {headerIcon}
                </span>
                <p className={cardStyles.label}>{label}</p>
                <IconButton aria-label={`${label} 접기`} onClick={collapse}>
                  <IconXmarkLine />
                </IconButton>
              </div>
              <div className={cardStyles.titleGroup}>
                <h2 id={titleId} className={cardStyles.title}>
                  {title}
                </h2>
                <p className={cardStyles.description}>{description}</p>
              </div>
              {preview}
            </div>
          </FloatingCard.Body>
          <FloatingCard.Footer>
            <Button
              ref={detailButtonRef}
              variant='dark'
              display='block'
              onClick={openDetail}
            >
              {detailLabel}
            </Button>
          </FloatingCard.Footer>
        </FloatingCard>
      )}
    </section>
  );
}

/** 자기소개서 첫 문항 미리보기. 답변은 두 줄까지 보여준다. */
export function ResumePreview({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  return (
    <div className={styles.previewBox}>
      <p className={styles.resumeQuestion}>{question}</p>
      <p className={styles.resumeAnswer}>{answer}</p>
    </div>
  );
}
