import { RouterProvider } from 'react-router/dom';
import { Button } from '@/components/common/Button';
import { FullError } from '@/components/common/ErrorView';
import { router } from '@/router';
import { useAuthStore } from '@/stores/authStore';

export function App() {
  const sessionExpired = useAuthStore((state) => state.expired);
  if (!sessionExpired) return <RouterProvider router={router} />;
  return (
    <FullError
      title='다시 로그인해 주세요.'
      description='로그인한 지 14일이 지났거나, 다른 기기에서 비밀번호가 바뀌었어요.'
    >
      <Button
        size='large'
        onClick={async () => {
          const { pathname, search, hash } = router.state.location;
          await router.navigate('/login', {
            replace: true,
            state: { sessionReturnTo: pathname + search + hash },
          });
          useAuthStore.setState({ expired: false });
        }}
      >
        로그인하러 가기
      </Button>
    </FullError>
  );
}
