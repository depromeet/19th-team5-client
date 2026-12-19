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
        <Tag tone='green'>가입 완료</Tag>
        <h1 className={signup.title}>
          출입증 나왔어요
          <br />
          면접 화이팅이에요!
        </h1>
        <p className={s.description}>
          이제 모잉기업 면접을 볼 수 있어요.
          <br />
          면접을 볼수록 레벨이 올라 면접 마스터에 가까워져요.
        </p>
        <div className={s.journey}>
          <h2>합격까지의 여정</h2>
          <ol>
            {passLevels.map(({ level, label, minInterviews }) => (
              <li
                key={level}
                aria-current={level === progress.level ? 'step' : undefined}
              >
                <span>Lv.{level}</span>
                {label}
                {level === progress.level ? (
                  <Tag>지금</Tag>
                ) : (
                  <small>면접 {minInterviews}회</small>
                )}
              </li>
            ))}
          </ol>
        </div>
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
