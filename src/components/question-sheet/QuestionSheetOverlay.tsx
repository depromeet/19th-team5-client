import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/common/Button';
import { useAuthStore } from '@/stores/authStore';
import { refreshQuestionSheets } from '@/stores/question-sheet/questionSheetStore';
import { QuestionSheet, type QuestionSheetProps } from './QuestionSheet';
import * as styles from './QuestionSheetOverlay.css';

type QuestionSheetOverlayProps = Omit<
  QuestionSheetProps,
  'titleId' | 'onExit'
> & {
  isOpen: boolean;
  onClose: () => void;
};

function AccountQuestionSheet(props: QuestionSheetProps & { email: string }) {
  const { email, ...sheetProps } = props;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    // The persisted snapshot contains every interview for this account.
    void (async () => {
      try {
        await navigator.locks.request(
          `moing:question-sheets:${email}`,
          { signal: controller.signal },
          async () => {
            await refreshQuestionSheets(email);
            if (controller.signal.aborted) return;
            setReady(true);
            await new Promise<void>((resolve) =>
              controller.signal.addEventListener('abort', () => resolve(), {
                once: true,
              }),
            );
          },
        );
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    })();
    return () => controller.abort();
  }, [email]);
  if (ready) return <QuestionSheet {...sheetProps} />;
  return (
    <div>
      <h2 id={props.titleId}>질문지 열기</h2>
      <p role='status'>
        {failed
          ? '질문지를 열지 못했어요. 다시 시도해 주세요.'
          : '다른 탭에서 질문지를 열었다면 닫아 주세요. 최신 질문을 불러오는 중이에요.'}
      </p>
      <Button onClick={props.onExit}>닫기</Button>
    </div>
  );
}

/**
 * 면접관이 로비에서 여는 2부 질문지. 페이지를 옮기지 않고 공간 위에 띄워
 * 3D 씬과 대기실 연결을 유지한다. 앞서 써 둔 질문을 그대로 불러온다.
 */
export function QuestionSheetOverlay({
  isOpen,
  onClose,
  ...sheetProps
}: QuestionSheetOverlayProps) {
  const email = useAuthStore((state) => state.email);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.overlay}
      aria-labelledby={titleId}
      closedby='none'
      // closedby를 모르는 브라우저에서도 Esc로 닫히지 않게 한다. 나갈 때는 저장 버튼을 쓴다.
      onCancel={(event) => event.preventDefault()}
    >
      {isOpen &&
        (email ? (
          <AccountQuestionSheet
            key={email}
            email={email}
            {...sheetProps}
            titleId={titleId}
            onExit={onClose}
          />
        ) : (
          <QuestionSheet {...sheetProps} titleId={titleId} onExit={onClose} />
        ))}
    </dialog>
  );
}
