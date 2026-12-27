import { isAxiosError, isCancel } from 'axios';

export function retryRead(failures: number, error: unknown) {
  if (
    failures >= 2 ||
    !isAxiosError(error) ||
    isCancel(error) ||
    error.config?.method !== 'get'
  )
    return false;
  const status = error.response?.status;
  return status === undefined || status === 408 || status >= 500;
}

export const retryDelay = (attempt: number) => 300 * 2 ** attempt;
