import { AuthLayout } from './AuthLayout';
import { VerifiedPasswordForm } from './components/VerifiedPasswordForm';

export function SignupPage() {
  return (
    <AuthLayout
      screen='signup'
      title='방문 출입증부터 만들어요'
      description='로그인 정보를 입력해주세요.'
    >
      <VerifiedPasswordForm purpose='SIGNUP' />
    </AuthLayout>
  );
}
