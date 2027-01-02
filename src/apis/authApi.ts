import { retryDelay, retryRead } from '@/queries/retryRead';
import { useAuthStore } from '@/stores/authStore';
import {
  deleteSignupProgress,
  updateSignupProgress,
} from '@/stores/signup/signupStorage';
import type { AuthCredentials, AuthDataSource } from '@/types/auth';
import {
  apiClient,
  clearSession,
  refreshSession,
  sessionClient,
  sessionKey,
  startSession,
} from './client';
import { getApiErrorInfo } from './getApiErrorInfo';
import { getMember, saveMemberProgress } from './memberApi';

async function loadMember(signal?: AbortSignal) {
  const session = localStorage.getItem(sessionKey);
  const member = await getMember(signal);
  await saveMemberProgress(member);
  signal?.throwIfAborted();
  if (session !== localStorage.getItem(sessionKey))
    throw new Error('Session changed');
  useAuthStore.setState({ email: member.email });
  return member;
}

async function authenticate(
  mode: 'login' | 'signup',
  credentials: AuthCredentials,
  signal?: AbortSignal,
) {
  try {
    const { data } = await sessionClient.post<{ accessToken: string }>(
      `/api/v1/auth/${mode}`,
      credentials,
      { signal },
    );
    startSession(data.accessToken);
  } catch (error) {
    const { status, code } = getApiErrorInfo(error);
    if (code === 'DUPLICATE_EMAIL') return 'duplicate-email';
    if (mode === 'login' && status === 401) return 'invalid-credentials';
    throw error;
  }
  const member = await loadMember(signal);
  return member.nickname ? 'success' : 'onboarding';
}

export async function restoreAuth() {
  useAuthStore.setState({ email: null });
  if (!localStorage.getItem(sessionKey)) return;
  try {
    await refreshSession();
    // 재발급은 반복하지 않고 회원 정보 조회만 재시도한다.
    for (let attempt = 0; ; attempt++) {
      try {
        await loadMember();
        break;
      } catch (error) {
        if (!retryRead(attempt, error)) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelay(attempt)),
        );
      }
    }
  } catch (error) {
    // refreshSession clears an invalid session; any remaining session can still recover.
    if (localStorage.getItem(sessionKey)) throw error;
  }
}

export const authApi: AuthDataSource = {
  signup: (credentials, signal) => authenticate('signup', credentials, signal),
  login: (credentials, signal) => authenticate('login', credentials, signal),
  currentEmail: () => useAuthStore.getState().email,
  async logout() {
    const { email } = useAuthStore.getState();
    const session = localStorage.getItem(sessionKey);
    await sessionClient.post('/api/v1/auth/logout');
    if (session !== localStorage.getItem(sessionKey)) return;
    clearSession();
    if (email)
      await updateSignupProgress(email, {
        pass: undefined,
        avatar: undefined,
      });
  },
  async withdraw() {
    const { email } = useAuthStore.getState();
    if (!email) throw new Error('Missing member email');
    await apiClient.delete('/api/v1/members/me');
    clearSession();
    await deleteSignupProgress(email);
  },
  async resetPassword(credentials, signal) {
    await sessionClient.post('/api/v1/auth/password-reset', credentials, {
      signal,
    });
    clearSession();
    return 'success';
  },
};

export async function getPrivacyTerms({ signal }: { signal: AbortSignal }) {
  const { data } = await sessionClient.get<{
    version: string;
    content: string;
  }>('/api/v1/terms/privacy', { signal });
  if (!data.version?.trim() || !data.content?.trim())
    throw new Error('Missing privacy terms');
  return data;
}
