import { IconChevronRightLine } from '@karrotmarket/react-monochrome-icon';
import { useRef, useState } from 'react';
import { authApi } from '@/apis/authApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorDialog } from '@/components/common/ErrorDialog';
import * as styles from '../MyPage.css';

export function AccountAction({ action }: { action: 'logout' | 'withdraw' }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<
    'closed' | 'confirm' | 'pending' | 'error' | 'retrying'
  >('closed');
  const isPending = status === 'pending' || status === 'retrying';
  const withdrawing = action === 'withdraw';
  const label = withdrawing ? '회원탈퇴' : '로그아웃';

  function close() {
    if (!isPending) setStatus('closed');
  }

  async function confirm() {
    if (isPending) return;
    setStatus(status === 'error' ? 'retrying' : 'pending');
    try {
      await authApi[action]();
      setStatus('closed');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'error' || status === 'retrying')
    return (
      <ErrorDialog
        title={`${label}에 실패했어요`}
        pending={isPending}
        onClose={close}
        onRetry={confirm}
      />
    );
  return (
    <>
      <button
        type='button'
        className={withdrawing ? styles.withdraw : styles.logout}
        onClick={() => {
          dialog.current?.style.setProperty(
            '--account-scroll-y',
            `${window.scrollY}px`,
          );
          setStatus('confirm');
        }}
      >
        {label}
        {withdrawing && <IconChevronRightLine size={20} aria-hidden />}
      </button>
      <Dialog
        ref={dialog}
        className={styles.accountDialog}
        isOpen={status !== 'closed'}
        closedby='closerequest'
        onCancel={close}
      >
        <Dialog.Header>
          {withdrawing ? '정말 탈퇴할까요?' : '로그아웃할까요?'}
        </Dialog.Header>
        <Dialog.Description>
          {withdrawing ? (
            <>
              탈퇴하면 면접 기록, 받은 피드백, 면접권이 모두 사라져요.
              <br />
              탈퇴한 계정은 되돌릴 수 없어요.
            </>
          ) : (
            '로그인 하면 다시 서비스를 이용할 수 있어요.'
          )}
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            disabled={isPending}
            onClick={close}
          >
            취소
          </Button>
          <Button
            variant={withdrawing ? 'danger' : 'dark'}
            size='large'
            display='block'
            disabled={isPending}
            onClick={confirm}
          >
            {isPending ? '처리 중…' : withdrawing ? '탈퇴하기' : '로그아웃'}
          </Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
