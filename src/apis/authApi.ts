import { authMock } from '@/mocks/authMock';
import { useAuthStore } from '@/stores/authStore';
import {
  deleteSignupProgress,
  updateSignupProgress,
} from '@/stores/signup/signupStorage';
import type { AuthCredentials, AuthDataSource } from '@/types/auth';
import {
  apiClient,
  clearSession,
  offlineAuth,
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
  useAuthStore.setState({ email: member.email, resetTicket: null });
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
    const { status } = getApiErrorInfo(error);
    if (mode === 'signup' && status === 409) return 'duplicate-email';
    if (mode === 'login' && status === 401) return 'invalid-credentials';
    throw error;
  }
  const member = await loadMember(signal);
  return member.nickname ? 'success' : 'onboarding';
}

export async function restoreAuth() {
  if (offlineAuth) return;
  useAuthStore.setState({ email: null, resetTicket: null });
  if (!localStorage.getItem(sessionKey)) return;
  try {
    await refreshSession();
    await loadMember();
  } catch (error) {
    // refreshSession clears an invalid session; any remaining session can still recover.
    if (localStorage.getItem(sessionKey)) throw error;
  }
}

export const authApi: AuthDataSource = offlineAuth
  ? authMock
  : {
      signup: (credentials, signal) =>
        authenticate('signup', credentials, signal),
      login: (credentials, signal) =>
        authenticate('login', credentials, signal),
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
      async requestPasswordReset() {
        throw new Error('Password recovery unavailable');
      },
      async resetPassword() {
        return 'invalid-link';
      },
    };
