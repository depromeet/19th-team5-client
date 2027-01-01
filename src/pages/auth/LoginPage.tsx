import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { authApi } from '@/apis/authApi';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/common/TextField';
import { useAuthForm } from '@/hooks/auth/useAuthForm';
import { emailPattern } from '@/utils/authPassword';
import { AuthLayout, AuthToast } from './AuthLayout';
import * as styles from './AuthLayout.css';

export function LoginPage() {
  const { state } = useLocation();
  const { onSubmit, pending, failure, error, clearFailure } = useAuthForm(
    authApi.login,
    'login',
  );
  const [resetNotice, setResetNotice] = useState(!!state?.passwordReset);
  const [valid, setValid] = useState(false);
  const [invalidEmail, setInvalidEmail] = useState(false);
  const rejected = failure === 'invalid-credentials';
  return (
    <AuthLayout
      title='출입증 확인할게요'
      screen={rejected ? 'loginError' : 'login'}
      description={
        rejected ? '이메일로 로그인해 주세요.' : '로그인 정보를 입력해주세요.'
      }
    >
      <form
        method='post'
        aria-busy={pending}
        onSubmit={onSubmit}
        onChange={(event) => {
          clearFailure();
          setResetNotice(false);
          setValid(event.currentTarget.matches(':valid'));
        }}
      >
        <div className={styles.loginFields}>
          <TextField
            label='이메일'
            name='email'
            type='email'
            autoComplete='username'
            placeholder='이메일을 입력해 주세요'
            pattern={emailPattern.source}
            required
            readOnly={pending}
            error={rejected || invalidEmail}
            onChange={(event) =>
              setInvalidEmail(
                !event.target.validity.valid && !!event.target.value,
              )
            }
            helperText={
              invalidEmail ? '이메일 형식을 확인해 주세요.' : undefined
            }
          />
          <TextField
            label='비밀번호'
            name='password'
            type='password'
            autoComplete='current-password'
            showPasswordToggle={false}
            placeholder='비밀번호를 입력해 주세요'
            required
            readOnly={pending}
            error={rejected}
          />
        </div>
        <Button
          disabled={pending || !valid}
          type='submit'
          size='large'
          display='block'
        >
          {pending ? '로그인 중…' : '로그인'}
        </Button>
        {resetNotice && (
          <AuthToast message='비밀번호를 변경했어요. 다시 로그인해 주세요.' />
        )}
        {error && <AuthToast message={error} error />}
      </form>
      <div className={styles.loginLinks}>
        <Link className={styles.signupLink} to='/signup' state={state}>
          회원가입
        </Link>
        <span className={styles.divider} aria-hidden='true' />
        <Link className={styles.forgotLink} to='/forgot-password' state={state}>
          비밀번호 찾기
        </Link>
      </div>
    </AuthLayout>
  );
}
