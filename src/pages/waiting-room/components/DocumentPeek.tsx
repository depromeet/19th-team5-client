import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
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
  /** 실제 면접자 대기실은 마우스를 올렸을 때도 요약을 표시한다. */
  expandOnHover?: boolean;
  isDetailOpen?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  className?: string;
  failure?: ReactNode;
  notice?: ReactNode;
  showBadge?: boolean;
  extraAction?: ReactNode;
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
  expandOnHover = false,
  isDetailOpen = false,
  onExpandedChange,
  className,
  failure,
  notice,
  showBadge = true,
  extraAction,
}: DocumentPeekProps) {
  const cardId = useId();
  const titleId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const detailButtonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const [expandedBy, setExpandedBy] = useState<'hover' | 'activate' | null>(
    defaultExpanded ? 'activate' : null,
  );
  const isExpanded = expandedBy !== null;
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const hovered = useRef(false);
  const detailWasOpen = useRef(isDetailOpen);
  const [hasExpanded, setHasExpanded] = useState(defaultExpanded);
  // 펼치거나 접은 뒤 포커스를 옮길 곳
  const focusTarget = useRef<'card' | 'toggle' | null>(null);

  useEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = null;
    if (target === 'card' && isExpanded)
      (
        detailButtonRef.current ?? cardRef.current?.querySelector('button')
      )?.focus();
    if (target === 'toggle' && !isExpanded) toggleRef.current?.focus();
  }, [isExpanded]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    const wasOpen = detailWasOpen.current;
    detailWasOpen.current = isDetailOpen;
    if (!wasOpen || isDetailOpen) return;
    // 전체 서류 모달이 닫힌 뒤 원래 버튼으로 복귀한다.
    const frame = requestAnimationFrame(() => toggleRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isDetailOpen]);

  function expand(mode: 'hover' | 'activate') {
    clearTimeout(hoverTimer.current);
    if (mode === 'activate') focusTarget.current = 'card';
    onExpandedChange?.(true);
    setExpandedBy(mode);
    setHasExpanded(true);
  }

  const collapse = useCallback(() => {
    clearTimeout(hoverTimer.current);
    // 카드 안에 있던 포커스가 사라지지 않게 버튼으로 돌려준다.
    if (cardRef.current?.contains(document.activeElement)) {
      focusTarget.current = 'toggle';
    }
    setExpandedBy(null);
    onExpandedChange?.(false);
  }, [onExpandedChange]);

  // 마우스로만 펼쳐서 포커스가 카드 밖에 있어도 Escape로 닫을 수 있다.
  useEffect(() => {
    if (expandedBy !== 'hover') return;
    function dismiss(event: KeyboardEvent) {
      if (
        event.key === 'Escape' &&
        !cardRef.current?.contains(document.activeElement)
      )
        collapse();
    }
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [expandedBy, collapse]);

  function openDetail() {
    collapse();
    onOpenDetail();
  }

  return (
    <section
      aria-label={label}
      className={[styles.peek, className].filter(Boolean).join(' ')}
      onPointerEnter={(event) => {
        if (!expandOnHover || event.pointerType !== 'mouse') return;
        if (
          event.target instanceof Node &&
          noticeRef.current?.contains(event.target)
        )
          return;
        hovered.current = true;
        if (
          isExpanded ||
          isDetailOpen ||
          document.activeElement === toggleRef.current
        )
          return;
        // 클릭 동작을 먼저 처리할 수 있게 짧은 유예를 둔다.
        hoverTimer.current = setTimeout(() => expand('hover'), 180);
      }}
      onPointerLeave={(event) => {
        if (!expandOnHover || event.pointerType !== 'mouse') return;
        hovered.current = false;
        clearTimeout(hoverTimer.current);
        if (
          expandedBy === 'hover' &&
          !cardRef.current?.contains(document.activeElement)
        )
          collapse();
      }}
    >
      {!isExpanded && !isDetailOpen && notice && (
        <div ref={noticeRef} className={styles.notice}>
          {notice}
        </div>
      )}
      <FloatingButton
        ref={toggleRef}
        tone={tone}
        icon={icon}
        badge={failure ? '!' : showBadge && !hasExpanded}
        aria-label={`${label} 펼치기${failure ? ' · 조회 실패' : hasExpanded || !showBadge ? '' : ' · 확인 전'}`}
        aria-expanded={isExpanded}
        aria-controls={cardId}
        hidden={isExpanded}
        onClick={() => expand('activate')}
      />
      {isExpanded && (
        <FloatingCard
          ref={cardRef}
          id={cardId}
          className={styles.card}
          aria-label={failure ? label : undefined}
          aria-labelledby={failure ? undefined : titleId}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              collapse();
            }
          }}
          onBlur={(event) => {
            if (
              expandedBy === 'hover' &&
              !hovered.current &&
              !event.currentTarget.contains(event.relatedTarget)
            )
              collapse();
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
              {failure ?? (
                <>
                  <div className={cardStyles.titleGroup}>
                    <h2 id={titleId} className={cardStyles.title}>
                      {title}
                    </h2>
                    <p className={cardStyles.description}>{description}</p>
                  </div>
                  {preview}
                </>
              )}
            </div>
          </FloatingCard.Body>
          {!failure && (
            <FloatingCard.Footer>
              {extraAction}
              <Button
                ref={detailButtonRef}
                variant='dark'
                display='block'
                onClick={openDetail}
              >
                {detailLabel}
              </Button>
            </FloatingCard.Footer>
          )}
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

/** 서류·질문 요약 카드에서 공통으로 사용하는 항목별 수량 목록. */
export function DocumentCounts({
  items,
  tone = 'neutral',
}: {
  items: readonly { id: string; label: string; value: string }[];
  tone?: 'neutral' | 'sky';
}) {
  return (
    <dl
      className={
        tone === 'neutral' ? styles.resumeCounts : styles.questionCounts
      }
    >
      {items.map(({ id, label, value }) => (
        <div key={id}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
