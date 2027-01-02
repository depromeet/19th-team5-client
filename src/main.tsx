import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { restoreAuth } from '@/apis/authApi';
import { sessionKey } from '@/apis/client';
import {
  FullError,
  RetryButton,
  RouteError,
} from '@/components/common/ErrorView';
import '@/styles/global.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('#root 요소를 찾을 수 없습니다.');
}

const root = createRoot(rootElement);
window.addEventListener('storage', (event) => {
  if (event.key === sessionKey) window.location.reload();
});
async function start() {
  try {
    await restoreAuth();
  } catch {
    root.render(
      <FullError title='로그인 상태를 확인하지 못했어요.'>
        <RetryButton retry={start} />
      </FullError>,
    );
    return;
  }
  // 라우터의 첫 미들웨어가 실행되기 전에 로그인 정보를 복구한다.
  try {
    const { App } = await import('@/App');
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch {
    root.render(<RouteError />);
  }
}
void start();
