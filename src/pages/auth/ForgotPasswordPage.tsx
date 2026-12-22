import { Link, useLocation } from 'react-router';
import { AuthLayout } from './AuthLayout';
import * as styles from './AuthLayout.css';
import { VerifiedPasswordForm } from './components/VerifiedPasswordForm';

export function ForgotPasswordPage() {
  const { state } = useLocation();
  return (
    <AuthLayout
      title='비밀번호를 새로 만들어요'
      description='가입한 이메일과 새 비밀번호를 입력해 주세요.'
    >
      <VerifiedPasswordForm purpose='PASSWORD_RESET' />
      <div className={styles.links}>
        <Link className={styles.link} to='/login' state={state}>
          로그인으로 돌아가기
        </Link>
      </div>
    </AuthLayout>
  );
}
