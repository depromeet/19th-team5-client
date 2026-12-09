import { isAxiosError } from 'axios';

export function getApiErrorInfo(error: unknown) {
  const response = isAxiosError<{ code?: unknown }>(error)
    ? error.response
    : undefined;
  const code = response?.data?.code;
  return {
    status: response?.status,
    code: typeof code === 'string' ? code : undefined,
  };
}
