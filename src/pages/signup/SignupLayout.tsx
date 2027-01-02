import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useMatch } from 'react-router';
import { signupApi } from '@/apis/signupApi';
import { ReadError } from '@/components/common/ReadError';
import { signupPaths } from '@/constants/common/paths';
import { useSignupProgress } from '@/hooks/signup/useSignupProgress';
import { failedReads } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { SignupContent } from './components/SignupContent';
import * as styles from './SignupLayout.css';

export function SignupLayout() {
  const email = useAuthStore((state) => state.email);
  const { state } = useLocation();
  if (!email)
    return <Navigate to={signupPaths.account} state={state} replace />;
  return <SignupDraftLoader key={email} email={email} />;
}

function SignupDraftLoader({ email }: { email: string }) {
  const onPass = useMatch(signupPaths.pass);
  const { state } = useLocation();
  const options = useQuery({
    queryKey: ['signup', 'options'],
    queryFn: signupApi.getOptions,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const progress = useSignupProgress(email);

  const failures = failedReads(options, progress);
  if (failures.length)
    return (
      <ReadError queries={failures} title='가입 정보를 불러오지 못했어요.' />
    );
  if (!options.data || !progress.data)
    return (
      <main className={styles.main} role='status'>
        가입 정보를 불러오는 중이에요.
      </main>
    );
  if (progress.data.pass && !onPass)
    return <Navigate to={signupPaths.pass} state={state} replace />;
  return (
    <SignupContent
      email={email}
      options={options.data}
      progress={progress.data}
    />
  );
}
