import { QueryClient } from '@tanstack/react-query';
import { isCancel } from 'axios';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { retryDelay, retryRead } from './retryRead';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: retryRead,
      retryDelay,
      throwOnError(error, query) {
        return isPageError(error, query.state.data);
      },
    },
  },
});

// 실시간 방 연결과 열려 있는 대화상자, 헤더의 잔액은 페이지 진입과 독립적이다.
for (const key of [
  'waiting-room',
  'portfolio-preview',
  'ticket-balance',
  'rooms',
]) {
  queryClient.setQueryDefaults([key], { throwOnError: false });
}

export function isPageError(error: unknown, data: unknown) {
  const { status, code } = getApiErrorInfo(error);
  if (
    isCancel(error) ||
    code === 'RESULT_NOT_READY' ||
    code === 'DOCUMENTS_NOT_OPEN'
  )
    return false;
  // 이미 표시 중인 내용과 초안은 일시적인 백그라운드 갱신 실패로 지우지 않는다.
  if (data !== undefined && status !== 403 && status !== 404) return false;
  return true;
}
