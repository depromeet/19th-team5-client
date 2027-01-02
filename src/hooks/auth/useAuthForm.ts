import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  interviewPaths,
  myPagePaths,
  signupPaths,
} from '@/constants/common/paths';
import type { AuthOperation } from '@/types/auth';

type AuthMode = 'login' | 'signup' | 'reset';

const messages = {
  'duplicate-email': '이미 가입된 이메일입니다.',
  'invalid-verification': '이메일 인증이 만료됐어요. 다시 인증해 주세요.',
  'invalid-password': '비밀번호는 8~64자로 영문과 숫자를 포함해야 해요.',
  'terms-changed':
    '개인정보 처리방침이 변경됐어요. 새 내용을 확인하고 다시 동의해 주세요.',
  'invalid-credentials': '이메일 또는 비밀번호를 확인해 주세요.',
  unavailable: '계정 정보를 처리하지 못했어요. 다시 시도해 주세요.',
};

export function useAuthForm(submit: AuthOperation, mode: AuthMode) {
  const navigate = useNavigate();
  const { search, hash, state } = useLocation();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<keyof typeof messages | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || !event.currentTarget.matches(':valid')) return;
    const data = new FormData(event.currentTarget);
    const email = data.get('email');
    const password = data.get('password');
    if (typeof email !== 'string' || typeof password !== 'string') return;
    const request = new AbortController();
    active.current = request;
    setPending(true);
    setFailure(null);
    try {
      const result = await submit({ email, password }, request.signal);
      if (request.signal.aborted) return;
      if (result === 'success' || result === 'onboarding') {
        if (mode === 'reset') {
          navigate('/login', {
            replace: true,
            state: { ...state, passwordReset: true },
          });
        } else if (mode === 'login' && result === 'success') {
          const returnTo: unknown = state?.myPageReturnTo;
          const restore: unknown = state?.sessionReturnTo;
          const destination =
            typeof restore === 'string' &&
            /^\/(?![/\\])/.test(restore) &&
            new URL(restore, location.origin).origin === location.origin &&
            !restore.startsWith('/login')
              ? restore
              : typeof returnTo === 'string' &&
                  (returnTo === myPagePaths.profile ||
                    returnTo.startsWith(`${myPagePaths.profile}/`) ||
                    returnTo.startsWith(`${myPagePaths.profile}?`) ||
                    returnTo.startsWith(`${myPagePaths.profile}#`))
                ? returnTo
                : interviewPaths.lobbyHome;
          navigate(destination, { replace: true, state });
        } else
          navigate({ pathname: signupPaths.avatar, search, hash }, { state });
      } else {
        setFailure(result);
      }
    } catch {
      if (!request.signal.aborted) setFailure('unavailable');
    } finally {
      active.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }
  return {
    onSubmit,
    pending,
    failure,
    clearFailure: () => setFailure(null),
    error: failure && messages[failure],
  };
}
