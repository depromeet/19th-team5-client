import { offlineAuth } from '@/apis/client';
import type { Purpose } from '@/apis/emailVerificationApi';
import { startWriteReviewSession } from '@/mocks/review/writeReviewSession';
import { queryClient } from '@/queries/queryClient';
import { saveAuthSession, useAuthStore } from '@/stores/authStore';
import { clearQuestionSheets } from '@/stores/question-sheet/questionSheetStore';
import { clearReservations } from '@/stores/reservation/reservationStore';
import { deleteSignupProgress } from '@/stores/signup/signupStorage';
import type { AuthDataSource, AuthResult } from '@/types/auth';
import { passwordPattern } from '@/utils/authPassword';

const accountPrefix = 'moing:mock:account:v1:';

const encoder = new TextEncoder();

async function passwordVerifier(password: string, salt: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(salt),
      iterations: 600_000,
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function readAccount(key: string) {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  const record: unknown = JSON.parse(raw);
  if (
    !record ||
    typeof record !== 'object' ||
    !('salt' in record) ||
    typeof record.salt !== 'string' ||
    !('verifier' in record) ||
    typeof record.verifier !== 'string'
  ) {
    throw new Error('mock 계정 데이터를 읽을 수 없어요.');
  }
  return {
    salt: record.salt,
    verifier: record.verifier,
  };
}

const sentCodes = new Map<
  string,
  { day: string; count: number; sentAt: number }
>();

export function sendMockCode(email: string, purpose: Purpose) {
  const key = `${purpose}:${email.toLowerCase()}`;
  const sent = sentCodes.get(key);
  const now = Date.now();
  if (sent && now - sent.sentAt < 60_000)
    return {
      status: 'cooldown',
      seconds: 60 - Math.floor((now - sent.sentAt) / 1000),
    } as const;
  const day = new Date(now).toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
  });
  const count = sent?.day === day ? sent.count : 0;
  if (count >= 5) return { status: 'limited' } as const;
  sentCodes.set(key, { day, count: count + 1, sentAt: now });
  return { status: 'sent' } as const;
}

let verified:
  | { email: string; purpose: Purpose; token: string; expiresAt: number }
  | undefined;

export function confirmMockCode(email: string, purpose: Purpose, code: string) {
  const address = email.toLowerCase();
  const registered = !!readAccount(accountPrefix + address);
  if (code !== '123456' || registered !== (purpose === 'PASSWORD_RESET')) {
    return 'EMAIL_CODE_MISMATCH';
  }
  const token = crypto.randomUUID();
  verified = {
    email: address,
    purpose,
    token,
    expiresAt: Date.now() + 600_000,
  };
  return { verificationToken: token, expiresIn: 600 };
}

function consumeToken(token: string, purpose: Purpose) {
  if (
    !verified ||
    verified.token !== token ||
    verified.purpose !== purpose ||
    verified.expiresAt <= Date.now()
  )
    return;
  const { email } = verified;
  verified = undefined;
  return email;
}

export const authMock: AuthDataSource = {
  async signup({ email, password, verificationToken, privacyConsent }, signal) {
    if (!privacyConsent.agreed || privacyConsent.version !== 'mock')
      return 'terms-changed';
    if (consumeToken(verificationToken, 'SIGNUP') !== email.toLowerCase())
      return 'invalid-verification';
    const address = email.trim().toLowerCase();
    const accountKey = accountPrefix + address;
    // 같은 이메일로 여러 탭에서 가입해도 먼저 만든 계정의 비밀번호를 보존한다.
    return navigator.locks.request(
      accountKey,
      { signal },
      async (): Promise<AuthResult> => {
        if (localStorage.getItem(accountKey) !== null) return 'duplicate-email';
        const salt = crypto.randomUUID();
        const verifier = await passwordVerifier(password, salt);
        signal?.throwIfAborted();
        localStorage.setItem(accountKey, JSON.stringify({ salt, verifier }));
        try {
          saveAuthSession({ email: address });
        } catch (error) {
          localStorage.removeItem(accountKey);
          throw error;
        }
        return 'success';
      },
    );
  },
  async login({ email, password }, signal) {
    const address = email.trim().toLowerCase();
    const accountKey = accountPrefix + address;
    const account = readAccount(accountKey);
    if (!account) return 'invalid-credentials';
    if ((await passwordVerifier(password, account.salt)) !== account.verifier) {
      return 'invalid-credentials';
    }
    signal?.throwIfAborted();
    if (readAccount(accountKey)?.salt !== account.salt)
      return 'invalid-credentials';
    saveAuthSession({ email: address });
    return 'success';
  },
  async resetPassword({ verificationToken, newPassword }, signal) {
    if (!passwordPattern.test(newPassword)) return 'invalid-password';
    const email = consumeToken(verificationToken, 'PASSWORD_RESET');
    if (!email) return 'invalid-verification';
    const key = accountPrefix + email;
    return navigator.locks.request(
      key,
      { signal },
      async (): Promise<AuthResult> => {
        const account = readAccount(key);
        if (!account) return 'invalid-verification';
        const salt = crypto.randomUUID();
        const verifier = await passwordVerifier(newPassword, salt);
        signal?.throwIfAborted();
        localStorage.setItem(key, JSON.stringify({ salt, verifier }));
        try {
          saveAuthSession({ email: null });
        } catch (error) {
          localStorage.setItem(key, JSON.stringify(account));
          throw error;
        }
        return 'success';
      },
    );
  },
  currentEmail: () => useAuthStore.getState().email,
  logout() {
    saveAuthSession({ email: null });
    startWriteReviewSession();
    queryClient.clear();
  },
  async withdraw() {
    const { email } = useAuthStore.getState();
    if (!email) throw new Error('Missing member email');
    const key = accountPrefix + email;
    await navigator.locks.request(key, async () => {
      await deleteSignupProgress(email);
      clearQuestionSheets(email);
      clearReservations(email);
      localStorage.removeItem(key);
      authMock.logout();
    });
  },
};

function syncWithdrawal(event: StorageEvent) {
  const { email } = useAuthStore.getState();
  if (email && event.key === accountPrefix + email && event.newValue === null)
    authMock.logout();
}

if (offlineAuth) {
  window.addEventListener('storage', syncWithdrawal);
  import.meta.hot?.dispose(() =>
    window.removeEventListener('storage', syncWithdrawal),
  );
}
