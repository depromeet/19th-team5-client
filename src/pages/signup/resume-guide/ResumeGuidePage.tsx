import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { Glyph } from '@/components/common/Glyph';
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
    icon: 'questionCard',
    title: '내 경험에 맞춘 질문',
    description: '면접관이 이력서를 읽고 질문을 준비해요',
  },
  {
    icon: 'keyword',
    title: '더 구체적인 피드백',
    description: '어떤 경험이 잘 전달됐는지 키워드로 받아요',
  },
  {
    icon: 'pass',
    title: '한 번만 쓰면 계속 써요',
    description: '마이페이지에서 언제든 고칠 수 있어요',
  },
] as const;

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
      notice='지금은 건너뛸 수 있어요. 면접자로 예약하려면 서류가 하나 이상 필요해요.'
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
              <Glyph
                name={icon}
                color='gradient'
                tile
                className={styles.benefitIcon}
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
            variant='outline'
            disabled={completion.isPending}
            onClick={() => setConfirming(true)}
          >
            {completion.isPending ? '출입증 발급 중…' : '건너뛰기'}
          </Button>
          <Button
            variant='dark'
            size='large'
            display='block'
            disabled={completion.isPending}
            onClick={() => navigate(signupPaths.resume, { state })}
          >
            이력서 작성하기
          </Button>
          {confirming && (
            <ResumeConfirmationDialog
              isOpen
              pending={completion.isPending}
              failed={completion.isError}
              onClose={() => {
                if (!completion.isPending) setConfirming(false);
              }}
              onConfirm={() => completion.complete(draft)}
            />
          )}
        </div>
      </div>
    </SignupStep>
  );
}
