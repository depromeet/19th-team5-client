import { Link, Navigate, useLocation } from 'react-router';
import { Tag } from '@/components/common/Tag';
import { interviewPaths } from '@/constants/common/paths';
import { useSignupContext } from '@/hooks/signup/useSignupContext';
import { hasEnteredTutorial } from '@/pages/tutorial/tutorialEntry';
import { getSignupResumePath } from '@/utils/signup/avatarDraft';
import * as signup from '../SignupLayout.css';
import { PassPreview } from './components/PassPreview';
import * as s from './VisitorPassPage.css';

export function VisitorPassPage() {
  const {
    avatar: [draft],
    options: { passLevels },
    pass,
  } = useSignupContext();
  const { state } = useLocation();
  if (!pass) {
    return <Navigate to={getSignupResumePath(draft)} state={state} replace />;
  }
  const { avatar, nickname, issuedAt, progress } = pass;
  const currentLevel = passLevels.find(
    (entry) => entry.level === progress.level,
  );
  const levelLabel = currentLevel
    ? `Lv.${progress.level} ${currentLevel.label}`
    : `Lv.${progress.level}`;

  return (
    <div className={s.layout}>
      <PassPreview
        avatar={avatar}
        nickname={nickname}
        issuedAt={issuedAt}
        progress={progress}
        levelLabel={levelLabel}
      />
      <section className={s.details}>
        <Tag tone='violet' className={s.tag}>
          가입 완료
        </Tag>
        <h1 className={signup.title}>
          출입증 나왔어요
          <br />
          면접 화이팅이에요!
        </h1>
        <p className={s.description}>
          이제 모잉기업 면접을 볼 수 있어요.
          <br />
          모의면접을 통해 나의 면접 스킬을 다듬어가보세요!
        </p>
        <dl className={s.stats}>
          <div>
            <dt>받은 면접권</dt>
            <dd>{progress.ticketCount}장</dd>
          </div>
          <div>
            <dt>노쇼 경고</dt>
            <dd>
              {progress.noShowCount} / {progress.noShowLimit}
            </dd>
          </div>
        </dl>
        <div className={s.footer}>
          <Link
            className={s.entryLink}
            to={
              hasEnteredTutorial(issuedAt)
                ? interviewPaths.lobbyHome
                : interviewPaths.tutorial
            }
            state={{ passIssuedAt: issuedAt }}
          >
            로비로 입장하기
          </Link>
        </div>
      </section>
    </div>
  );
}
