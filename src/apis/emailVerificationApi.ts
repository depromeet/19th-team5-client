import { isAxiosError } from 'axios';
import { confirmMockCode, sendMockCode } from '@/mocks/authMock';
import { offlineAuth, sessionClient } from './client';
import { getApiErrorInfo } from './getApiErrorInfo';

export type Purpose = 'SIGNUP' | 'PASSWORD_RESET';
export type Verification = { verificationToken: string; expiresIn: number };
const endpoint = '/api/v1/auth/email-verifications';

export async function sendEmailCode(
  email: string,
  purpose: Purpose,
  signal: AbortSignal,
) {
  if (offlineAuth) return sendMockCode(email, purpose);
  try {
    await sessionClient.post(endpoint, { email, purpose }, { signal });
    return { status: 'sent' } as const;
  } catch (error) {
    const { status, code } = getApiErrorInfo(error);
    if (status === 429 && code === 'TOO_MANY_REQUESTS')
      return { status: 'rate-limited' } as const;
    if (code === 'EMAIL_CODE_COOLDOWN' && isAxiosError(error)) {
      const retry = Number(error.response?.headers['retry-after']);
      return {
        status: 'cooldown',
        seconds: retry > 0 && retry <= 60 ? Math.ceil(retry) : 60,
      } as const;
    }
    if (code === 'EMAIL_CODE_DAILY_LIMIT')
      return { status: 'limited' } as const;
    throw error;
  }
}

export async function confirmEmailCode(
  email: string,
  purpose: Purpose,
  code: string,
  signal: AbortSignal,
) {
  if (offlineAuth) return confirmMockCode(email, purpose, code);
  try {
    const { data } = await sessionClient.post<Verification>(
      `${endpoint}/confirm`,
      { email, purpose, code },
      { signal },
    );
    if (
      typeof data.verificationToken !== 'string' ||
      !data.verificationToken ||
      !Number.isFinite(data.expiresIn) ||
      data.expiresIn <= 0
    )
      throw new Error('Invalid verification response');
    return data;
  } catch (error) {
    const reason = getApiErrorInfo(error).code;
    if (reason === 'EMAIL_CODE_MISMATCH' || reason === 'EMAIL_CODE_EXPIRED')
      return reason;
    throw error;
  }
}
