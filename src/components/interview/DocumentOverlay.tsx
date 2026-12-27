import { IconChevronLeftLine } from '@karrotmarket/react-monochrome-icon';
import { type ReactNode, useId } from 'react';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import * as styles from './DocumentOverlay.css';
import { SheetCountdown } from './SheetCountdown';

type DocumentOverlayProps = {
  isOpen: boolean;
  title: string;
  background?: 'aurora';
  /** 화면 폭에 따라 GNB 높이가 달라지는 실제 대기실에서만 넘긴다. */
  topOffset?: number;
  /** 면접 시작까지 남은 초. 시작 시각을 모르면 비워 두고 남은 시간을 숨긴다. */
  remainingSeconds?: number;
  /** 서류를 닫고 다른 화면으로 이동할 때 뒤로 가기 대신 표시한다. */
  closeAction?: ReactNode;
  headerAction?: ReactNode;
  /** 뒤로 가기·Esc로 닫을 때 부른다. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * 대기실에서 서류를 읽기 전용으로 펼쳐 보는 전체 화면. 페이지를 옮기지 않고 공간 위에 띄워
 * 3D 씬과 대기실 연결을 유지한다. 고칠 내용이 없으니 Esc로도 닫는다.
 */
export function DocumentOverlay({
  isOpen,
  title,
  background,
  topOffset,
  remainingSeconds,
  closeAction,
  headerAction,
  onClose,
  children,
}: DocumentOverlayProps) {
  const titleId = useId();

  return (
    <Dialog
      isOpen={isOpen}
      className={
        background === 'aurora' ? styles.auroraOverlay : styles.overlay
      }
      style={
        topOffset === undefined
          ? undefined
          : { top: topOffset, height: `calc(100dvh - ${topOffset}px)` }
      }
      aria-labelledby={titleId}
      aria-describedby={undefined}
      closedby='closerequest'
      onCancel={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {isOpen && (
        <div className={styles.content}>
          <div className={styles.header}>
            <div className={styles.titleGroup}>
              {!closeAction && (
                <IconButton
                  size='large'
                  className={styles.backButton}
                  aria-label='대기실로 돌아가기'
                  onClick={onClose}
                >
                  <IconChevronLeftLine />
                </IconButton>
              )}
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
            </div>
            <div className={styles.actions}>
              {remainingSeconds !== undefined && (
                <SheetCountdown
                  label='면접 시작까지'
                  seconds={remainingSeconds}
                />
              )}
              {headerAction}
              {closeAction}
            </div>
          </div>
          {children}
        </div>
      )}
    </Dialog>
  );
}
