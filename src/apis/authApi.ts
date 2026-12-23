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
  if (offlineAuth) return;
  useAuthStore.setState({ email: null });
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
      async resetPassword(credentials, signal) {
        await sessionClient.post('/api/v1/auth/password-reset', credentials, {
          signal,
        });
        clearSession();
        return 'success';
      },
    };

export async function getPrivacyTerms({ signal }: { signal: AbortSignal }) {
  if (offlineAuth)
    return {
      version: 'mock',
      content:
        '개인정보 수집·이용 동의 (로컬 테스트용)\n\n이메일과 비밀번호를 회원 식별 및 로그인에 사용합니다. 모의 계정 정보는 이 브라우저의 사이트 데이터를 삭제할 때까지 보관합니다.\n\n필수 항목에 동의하지 않으면 회원가입이 제한됩니다.',
    };
  const { data } = await sessionClient.get<{
    version: string;
    content: string;
  }>('/api/v1/terms/privacy', { signal });
  if (!data.version?.trim() || !data.content?.trim())
    throw new Error('Missing privacy terms');
  return data;
}
