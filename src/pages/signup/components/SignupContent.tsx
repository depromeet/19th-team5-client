import { useState } from 'react';
import { Outlet, ScrollRestoration, useMatch } from 'react-router';
import { IconMoingLogo } from '@/assets/icons';
import * as gnb from '@/components/common/GNB.css';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { signupPaths } from '@/constants/common/paths';
import type { SignupContext } from '@/hooks/signup/useSignupContext';
import { useSignupDraftPersistence } from '@/hooks/signup/useSignupDraftPersistence';
import { createResumeStore } from '@/stores/signup/resumeStore';
import type { SignupProgress } from '@/stores/signup/signupStorage';
import type { SignupOptions } from '@/types/signup';
import { emptyAvatarDraft } from '@/utils/signup/avatarDraft';
import * as styles from '../SignupLayout.css';

type SignupContentProps = {
  email: string;
  options: SignupOptions;
  progress: SignupProgress;
};

export function SignupContent({
  email,
  options,
  progress,
}: SignupContentProps) {
  const draft = useState(progress.avatar ?? emptyAvatarDraft);
  const [resume] = useState(() => createResumeStore(progress.draft));
  const pass = useMatch(signupPaths.pass);
  const editor = useMatch(signupPaths.resume);
  const { saveError, syncResumeDraft } = useSignupDraftPersistence(
    email,
    draft[0],
    resume,
  );

  return (
    <div className={styles.signup} data-pass={!!pass}>
      <header className={gnb.header}>
        <div className={gnb.content}>
          <span
            className={gnb.logo}
            role='img'
            aria-label={gnbLabels.member.brand}
          >
            <IconMoingLogo aria-hidden />
          </span>
        </div>
      </header>
      <main className={editor ? undefined : styles.main}>
        {saveError && (
          <p className={styles.helper} role='alert'>
            이 브라우저에 작성 내용을 저장하지 못했어요.
          </p>
        )}
        <Outlet
          context={
            {
              avatar: draft,
              resume,
              syncResumeDraft,
              options,
              pass: progress.pass,
            } satisfies SignupContext
          }
        />
      </main>
      <ScrollRestoration />
    </div>
  );
}
