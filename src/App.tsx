import { RouterProvider } from 'react-router/dom';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorDialog } from '@/components/common/ErrorDialog';
import { useRequestDialog } from '@/hooks/common/useRequestError';
import { expired } from '@/pages/auth/AuthLayout.css';
import { router } from '@/router';
import { useAuthStore } from '@/stores/authStore';

function ActionError() {
  const failure = useRequestDialog((s) => s.failure);
  if (!failure) return null;
  const close = () => useRequestDialog.setState({ failure: undefined });
  return (
    <ErrorDialog
      title={failure.title}
      description={failure.description}
      onClose={close}
      onRetry={() => {
        close();
        failure.retry();
      }}
    />
  );
}

export function App() {
  const sessionExpired = useAuthStore((state) => state.expired);
  return (
    <>
      <RouterProvider router={router} />
      {!sessionExpired && <ActionError />}
      {sessionExpired && (
        <Dialog isOpen className={expired}>
          <Dialog.Header>다시 로그인해 주세요.</Dialog.Header>
          <Dialog.Description>
            로그인한 지 14일이 지났거나, 다른 기기에서 비밀번호가 바뀌었어요.
          </Dialog.Description>
          <Dialog.Footer>
            <Button
              variant='dark'
              size='large'
              display='block'
              onClick={() => {
                useAuthStore.setState({ expired: false });
                if (router.state.location.pathname !== '/login')
                  void router.navigate('/login', { replace: true });
              }}
            >
              확인
            </Button>
          </Dialog.Footer>
        </Dialog>
      )}
    </>
  );
}
