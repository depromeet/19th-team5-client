import {
  QueryCache,
  QueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { isCancel } from 'axios';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { retryDelay, retryRead } from './retryRead';

function accessLost(error: unknown) {
  const { status, code } = getApiErrorInfo(error);
  return (
    status === 401 ||
    status === 403 ||
    status === 404 ||
    code === 'DOCUMENTS_NOT_OPEN' ||
    code === 'QUESTION_CLOSED' ||
    code === 'RESULT_NOT_READY'
  );
}
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error, query) {
      // 권한이 사라진 뒤 다음 조회에서 통신 오류가 나도 예전 데이터가 다시 나타나지 않게 한다.
      if (query.state.data !== undefined && accessLost(error))
        query.setState({ data: undefined, dataUpdatedAt: 0 });
    },
  }),
  defaultOptions: {
    queries: { retry: retryRead, retryDelay, networkMode: 'always' },
    mutations: { retry: false, networkMode: 'always' },
  },
});

// 같은 키로 받은 데이터는 갱신 실패에도 유지하되 권한 상실·삭제 응답은 반영한다.
export function failedReads(...queries: UseQueryResult[]) {
  return queries.filter((query) => {
    if (query.isPending) return query.errorUpdatedAt > 0 && query.isFetching;
    if (!query.isError || isCancel(query.error)) return false;
    return query.data === undefined || accessLost(query.error);
  });
}
