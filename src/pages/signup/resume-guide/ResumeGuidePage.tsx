import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { signupPaths } from '@/constants/common/paths';
import { useSignupCompletion } from '@/hooks/signup/useSignupCompletion';
import { useSignupContext } from '@/hooks/signup/useSignupContext';
import { isCompleteAvatarDraft } from '@/utils/signup/avatarDraft';
import { SignupStep } from '../components/SignupStep';
import { ResumeConfirmationDialog } from '../resume/components/ResumeConfirmationDialog';
import * as styles from '../SignupLayout.css';
import { ResumePreview } from './components/ResumePreview';

const benefits = [
  {
    icon: 'resumeQuestion',
    title: '내 경험에 맞춘 2부 질문',
    description: '면접관이 이력서를 읽고 질문을 준비해요',
  },
  {
    icon: 'resumeFeedback',
    title: '더 구체적인 피드백',
    description: '어떤 경험이 잘 전달됐는지 키워드로 받아요',
  },
  {
    icon: 'resumeProfile',
    title: '한 번만 쓰면 계속 써요',
    description: '마이페이지에서 언제든 고칠 수 있어요',
  },
];

export function ResumeGuidePage() {
  const {
    avatar: [draft],
    options: { previewJobLabel },
  } = useSignupContext();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const completion = useSignupCompletion();
  const { state } = useLocation();
  if (!isCompleteAvatarDraft(draft))
    return <Navigate to={signupPaths.avatar} state={state} replace />;
  return (
    <SignupStep
      title='이력서 쓰면 질문이 깊어져요'
      notice='안 써도 기본 인성면접은 볼 수 있어요.'
      previewClassName={styles.resumePreview}
      preview={
        <ResumePreview
          avatar={draft.avatar}
          nickname={draft.nickname}
          jobLabel={previewJobLabel}
        />
      }
    >
      <div className={styles.controls}>
        <ul className={styles.benefits}>
          {benefits.map(({ icon, title, description }) => (
            <li key={icon} className={styles.benefit}>
              <img
                src={`/images/signup/${icon}.svg`}
                width={48}
                height={48}
                alt=''
              />
              <div>
                <h2 className={styles.benefitTitle}>{title}</h2>
                <p className={styles.benefitText}>{description}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <Button
            size='large'
            display='block'
            disabled={completion.isPending}
            onClick={() => navigate(signupPaths.resume, { state })}
          >
            이력서 작성하기
          </Button>
          <Button
            size='large'
            display='block'
            variant='outline'
            disabled={completion.isPending}
            onClick={() => setConfirming(true)}
          >
            {completion.isPending ? '출입증 발급 중…' : '건너뛰기'}
          </Button>
          {confirming && (
            <ResumeConfirmationDialog
              isOpen
              pending={completion.isPending}
              failed={completion.isError}
              onClose={() => {
                if (!completion.isPending) setConfirming(false);
              }}
              onConfirm={(careerId) =>
                completion.complete({ ...draft, careerId })
              }
            />
          )}
        </div>
      </div>
    </SignupStep>
  );
}
