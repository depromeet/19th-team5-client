import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import { restoreAuth } from '@/apis/authApi';
import { offlineAuth, sessionKey } from '@/apis/client';
import '@/styles/global.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('#root 요소를 찾을 수 없습니다.');
}

const root = createRoot(rootElement);
if (!offlineAuth)
  window.addEventListener('storage', (event) => {
    if (event.key === sessionKey) window.location.reload();
  });
async function start() {
  try {
    await restoreAuth();
  } catch {
    root.render(
      <main role='alert'>
        로그인 상태를 확인하지 못했어요.{' '}
        <button type='button' onClick={() => void start()}>
          다시 시도
        </button>
      </main>,
    );
    return;
  }
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void start();
