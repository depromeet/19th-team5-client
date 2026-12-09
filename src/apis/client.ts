import axios from 'axios';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';

export const offlineAuth =
  import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL;

const config = {
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
  withCredentials: true,
};
export const sessionClient = axios.create(config);
export const apiClient = axios.create(config);
export const sessionKey = 'moing:session';
let accessToken: string | null = null;
let generation = 0;
let refresh: Promise<void> | undefined;

export function startSession(token: string) {
  generation++;
  accessToken = token;
  localStorage.setItem(sessionKey, crypto.randomUUID());
  queryClient.clear();
}

export function clearSession() {
  generation++;
  accessToken = null;
  localStorage.removeItem(sessionKey);
  useAuthStore.setState({ email: null, resetTicket: null });
  queryClient.clear();
}

export function refreshSession() {
  const session = localStorage.getItem(sessionKey);
  const reissue = () =>
    sessionClient.post<{ accessToken: string }>('/api/v1/auth/reissue');
  refresh ??= navigator.locks
    .request(
      'moing:refresh',
      { signal: AbortSignal.timeout(config.timeout) },
      async () => {
        if (!session || session !== localStorage.getItem(sessionKey))
          throw new Error('Session changed');
        try {
          return await reissue();
        } catch (error) {
          if (
            !axios.isAxiosError(error) ||
            error.response?.data?.code !== 'REFRESH_IN_PROGRESS'
          )
            throw error;
          await new Promise((resolve) => setTimeout(resolve, 300));
          return reissue();
        }
      },
    )
    .then(({ data }) => {
      if (session !== localStorage.getItem(sessionKey))
        throw new Error('Session changed');
      accessToken = data.accessToken;
    })
    .catch((error) => {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        error.response.data?.code === 'REFRESH_TOKEN_INVALID' &&
        session === localStorage.getItem(sessionKey)
      )
        clearSession();
      throw error;
    })
    .finally(() => {
      refresh = undefined;
    });
  return refresh;
}

type SessionRequest = import('axios').InternalAxiosRequestConfig & {
  generation?: number;
  session?: string | null;
  retried?: boolean;
};

function isCurrentSession(request: SessionRequest) {
  return (
    request.generation === generation &&
    request.session === localStorage.getItem(sessionKey)
  );
}

apiClient.interceptors.request.use((request: SessionRequest) => {
  if (request.generation !== undefined && !isCurrentSession(request))
    throw new Error('Session changed');
  request.generation = generation;
  request.session = localStorage.getItem(sessionKey);
  if (accessToken)
    request.headers.set('Authorization', `Bearer ${accessToken}`);
  return request;
});
apiClient.interceptors.response.use(
  (response) => {
    const request: SessionRequest = response.config;
    if (!isCurrentSession(request))
      throw new axios.CanceledError('Session changed');
    return response;
  },
  async (error) => {
    if (!axios.isAxiosError(error)) throw error;
    const request: SessionRequest | undefined = error.config;
    if (
      !request ||
      error.response?.status !== 401 ||
      !['INVALID_TOKEN', 'TOKEN_EXPIRED'].includes(error.response.data?.code) ||
      !isCurrentSession(request) ||
      request.retried ||
      !accessToken
    )
      throw error;
    request.retried = true;
    if (request.headers.get('Authorization') === `Bearer ${accessToken}`)
      await refreshSession();
    return apiClient.request(request);
  },
);
