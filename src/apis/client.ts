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
    .request('moing:refresh', async () => {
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
    })
    .then(({ data }) => {
      if (session !== localStorage.getItem(sessionKey))
        throw new Error('Session changed');
      accessToken = data.accessToken;
    })
    .catch((error) => {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 401 ||
          error.response?.data?.code === 'REFRESH_IN_PROGRESS') &&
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
  retried?: boolean;
};

apiClient.interceptors.request.use((request: SessionRequest) => {
  if (request.generation !== undefined && request.generation !== generation)
    throw new Error('Session changed');
  request.generation = generation;
  if (accessToken)
    request.headers.set('Authorization', `Bearer ${accessToken}`);
  return request;
});
apiClient.interceptors.response.use(undefined, async (error) => {
  if (!axios.isAxiosError(error)) throw error;
  const request: SessionRequest | undefined = error.config;
  if (
    !request ||
    error.response?.status !== 401 ||
    request.generation !== generation ||
    request.retried ||
    !accessToken
  )
    throw error;
  request.retried = true;
  if (request.headers.get('Authorization') === `Bearer ${accessToken}`)
    await refreshSession();
  return apiClient.request(request);
});
