import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import { restoreAuth } from '@/apis/authApi';
import { sessionKey } from '@/apis/client';
import { ErrorDialog } from '@/components/common/ErrorDialog';
import { router } from '@/router';
import '@/styles/global.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('#root 요소를 찾을 수 없습니다.');
}

const root = createRoot(rootElement);
window.addEventListener('storage', (event) => {
  if (event.key === sessionKey) window.location.reload();
});
const initial = router.state.location;

function RestoreFailure() {
  const [pending, setPending] = useState(false);
  async function retry() {
    setPending(true);
    try {
      await restoreAuth();
      if (localStorage.getItem(sessionKey)) {
        await router.navigate(initial, { replace: true, state: initial.state });
      }
      renderApp();
    } catch {
      setPending(false);
    }
  }
  return (
    <ErrorDialog
      title='로그인 상태를 확인하지 못했어요'
      pending={pending}
      onClose={() => renderApp()}
      onRetry={retry}
    />
  );
}

function renderApp(failed = false) {
  root.render(
    <StrictMode>
      <App />
      {failed && <RestoreFailure />}
    </StrictMode>,
  );
}

async function start() {
  try {
    await restoreAuth();
    renderApp();
  } catch {
    await router.navigate('/login', { replace: true, state: initial.state });
    renderApp(true);
  }
}
void start();
