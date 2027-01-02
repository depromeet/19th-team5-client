import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { Button } from '@/components/common/Button';
import { ReadError } from '@/components/common/ReadError';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';

export function useMemberReview<T>(
  id: string,
  kind: string,
  fetch: (id: string, signal: AbortSignal) => Promise<T>,
) {
  const email = useAuthStore((state) => state.email);
  const valid = /^[1-9]\d*$/.test(id);
  const query = useQuery(
    {
      queryKey: ['review', email, kind, id],
      enabled: !!email && valid,
      queryFn: ({ signal }) => fetch(id, signal),
    },
    queryClient,
  );
  const failures = failedReads(query);
  let notice: ReactNode;
  if (!email) notice = <Link to='/login'>로그인 후 확인해 주세요.</Link>;
  else if (!valid) notice = '조회할 면접 정보를 찾을 수 없어요.';
  else if (failures.length) {
    const { code, status } = getApiErrorInfo(query.error);
    notice =
      code === 'RESULT_NOT_READY' ? (
        <div role='status'>
          아직 결과가 열리지 않았어요. 면접관이 모두 평가를 마치면 바로, 늦어도
          면접 당일 자정에 열려요.
          <Button onClick={() => void query.refetch()}>다시 조회</Button>
        </div>
      ) : (
        <ReadError
          queries={failures}
          title={
            status === 403
              ? '조회 권한이 없어요.'
              : status === 404
                ? '면접 정보를 찾을 수 없어요.'
                : undefined
          }
        />
      );
  } else if (!query.data) notice = '불러오는 중이에요.';
  return {
    data: failures.length ? undefined : query.data,
    notice,
    refetch: query.refetch,
    email,
  };
}
