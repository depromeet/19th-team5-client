import {
  type MutateOptions,
  type UseMutationOptions,
  useMutation,
} from '@tanstack/react-query';
import { useRequestError } from '@/hooks/common/useRequestError';
import { queryClient } from './queryClient';

// 각 실행에 넘긴 성공 콜백과 입력을 재시도에도 유지한다.
export function useActionMutation<T, V = void>(
  title: string,
  options: UseMutationOptions<T, Error, V> & {
    description?: (error: Error) => string | undefined;
    handled?: (error: Error) => boolean;
    retryInput?: (input: V) => V;
  },
) {
  const { description, handled, retryInput, ...config } = options;
  const mutation = useMutation(config, queryClient);
  const report = useRequestError();
  function mutate(input: V, callbacks?: MutateOptions<T, Error, V>) {
    mutation.mutate(input, {
      ...callbacks,
      onError: (error, ...args) => {
        callbacks?.onError?.(error, ...args);
        if (!handled?.(error))
          report(
            error,
            title,
            () => mutate(retryInput ? retryInput(input) : input, callbacks),
            description?.(error),
          );
      },
    });
  }
  return { ...mutation, mutate };
}
