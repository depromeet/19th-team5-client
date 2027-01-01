import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { authApi, getPrivacyTerms } from '@/apis/authApi';
import type { Purpose, Verification } from '@/apis/emailVerificationApi';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { Button } from '@/components/common/Button';
import { useAuthForm } from '@/hooks/auth/useAuthForm';
import { queryClient } from '@/queries/queryClient';
import { useAuthToast } from '../AuthLayout';
import * as styles from '../AuthLayout.css';
import { EmailVerification } from './EmailVerification';
import { NewPasswordFields } from './NewPasswordFields';
import { PrivacyConsent } from './PrivacyConsent';

export function VerifiedPasswordForm({ purpose }: { purpose: Purpose }) {
  const signup = purpose === 'SIGNUP';
  const terms = useQuery(
    {
      queryKey: ['privacyTerms'],
      queryFn: getPrivacyTerms,
      enabled: signup,
      refetchOnWindowFocus: false,
      retry: false,
    },
    queryClient,
  );
  const [agreedVersion, setAgreedVersion] = useState<string>();
  const [verification, setVerification] = useState<Verification | null>(null);
  const { toast, setNotice } = useAuthToast();
  const showError = useCallback(
    (message: string) => setNotice({ message, error: true }),
    [setNotice],
  );
  const handleVerified = useCallback(
    (result: Verification | null) => {
      setVerification(result);
      const message = signup
        ? '이메일 인증이 완료되었습니다'
        : '이메일 인증이 완료되었습니다.';
      setNotice(result ? { message } : undefined);
    },
    [signup, setNotice],
  );
  const [passwordsValid, setPasswordsValid] = useState(false);
  const version =
    terms.isSuccess && !terms.isFetching ? terms.data.version : undefined;
  const agreed = !!version && agreedVersion === version;
  const { pending, error, onSubmit, clearFailure } = useAuthForm(
    async (credentials, signal) => {
      if (!verification) return 'invalid-verification';
      const { verificationToken } = verification;
      try {
        if (!signup)
          return await authApi.resetPassword(
            { verificationToken, newPassword: credentials.password },
            signal,
          );
        setNotice(undefined);
        if (!version || !agreed) return 'terms-changed';
        return await authApi.signup(
          {
            ...credentials,
            verificationToken,
            privacyConsent: { agreed: true, version },
          },
          signal,
        );
      } catch (error) {
        const { code } = getApiErrorInfo(error);
        if (code === 'VERIFICATION_TOKEN_INVALID') {
          handleVerified(null);
          return 'invalid-verification';
        }
        if (code === 'TERMS_VERSION_MISMATCH') {
          setAgreedVersion(undefined);
          void terms.refetch();
          return 'terms-changed';
        }
        if (code === 'INVALID_PASSWORD_FORMAT') return 'invalid-password';
        throw error;
      }
    },
    signup ? 'signup' : 'reset',
  );
  useEffect(() => {
    if (signup && error) showError(error);
  }, [signup, error, showError]);
  useEffect(() => {
    if (signup && terms.error) showError('처리방침을 불러오지 못했어요.');
  }, [signup, terms.error, showError]);

  function clearError() {
    clearFailure();
    setNotice((current) => (current?.error ? undefined : current));
  }

  const ready = verification && passwordsValid && (!signup || agreed);
  return (
    <form
      method='post'
      aria-busy={pending}
      onSubmit={onSubmit}
      onChange={clearError}
    >
      <div className={signup ? styles.signupFields : styles.fields}>
        <EmailVerification
          purpose={purpose}
          verification={verification}
          onVerified={handleVerified}
          onError={signup ? showError : undefined}
        />
        <fieldset
          className={styles.passwords}
          disabled={pending}
          onChange={(event) =>
            setPasswordsValid(event.currentTarget.matches(':valid'))
          }
        >
          <NewPasswordFields purpose={purpose} />
        </fieldset>
      </div>
      {signup && (
        <PrivacyConsent
          toast={toast}
          version={version}
          content={terms.data?.content}
          failed={terms.isError}
          disabled={!version || pending}
          checked={agreed}
          onChange={(value) => {
            clearError();
            setAgreedVersion(value ? version : undefined);
          }}
          onRetry={() => {
            clearError();
            void terms.refetch();
          }}
        />
      )}
      <Button
        type='submit'
        size='large'
        display='block'
        variant='dark'
        disabled={pending || !ready}
      >
        {signup ? '다음' : pending ? '변경 중…' : '비밀번호 바꾸기'}
      </Button>
      {!signup && toast}
      {!signup && error && (
        <p role='alert' className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}
