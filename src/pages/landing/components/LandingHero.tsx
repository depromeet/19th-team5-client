import {
  IconArrowUpLine,
  IconChevronDownLine,
} from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { authApi } from '@/apis/authApi';
import { button } from '@/components/common/Button.css';
import * as navStyles from '@/components/common/GNB.css';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { interviewPaths } from '@/constants/common/paths';
import { useSignupProgress } from '@/hooks/signup/useSignupProgress';
import { useAuthStore } from '@/stores/authStore';
import { getSignupResumePath } from '@/utils/signup/avatarDraft';
import { canRenderSpaceScene } from '@/utils/space/webgl';
import * as styles from './LandingHero.css';

const LandingScene = lazy(() =>
  import('./LandingScene').then(({ LandingScene }) => ({
    default: LandingScene,
  })),
);

type LandingHeroProps = {
  entryTo: string;
};

export function LandingHero({ entryTo }: LandingHeroProps) {
  const hero = useRef<HTMLElement>(null);
  const [canRender] = useState(canRenderSpaceScene);
  const [pastHero, setPastHero] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const email = useAuthStore((state) => state.email);
  const signupProgress = useSignupProgress(email);
  const resumeSignupTo =
    email && signupProgress.data && !signupProgress.data.pass
      ? getSignupResumePath(signupProgress.data.avatar)
      : null;
  const labels = gnbLabels.guest;

  useEffect(() => {
    if (!hero.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPastHero(!entry.isIntersecting),
      {
        rootMargin: '-80px 0px 0px',
      },
    );
    observer.observe(hero.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header className={styles.header} data-scrolled={pastHero}>
        <div className={navStyles.content}>
          <a className={navStyles.logo} href='#top' aria-label={labels.home}>
            {labels.brand}
          </a>
          <nav className={navStyles.menu} aria-label={labels.navigation}>
            <Link className={styles.navItem} to={interviewPaths.lobbyHome}>
              {labels.lobby}
            </Link>
            <a href='#service' className={styles.navItem}>
              {labels.about}
            </a>
            {email === null && (
              <Link className={styles.login} to='/login'>
                {labels.login}
              </Link>
            )}
            {resumeSignupTo && (
              <Link className={styles.login} to={resumeSignupTo}>
                가입 이어하기
              </Link>
            )}
          </nav>
          {logoutError && (
            <span role='alert'>로그아웃하지 못했어요. 다시 시도해 주세요.</span>
          )}
          {email === null ? (
            <Link className={styles.headerCta} to='/signup'>
              회원가입
            </Link>
          ) : (
            <button
              type='button'
              className={styles.headerCta}
              onClick={async () => {
                try {
                  await authApi.logout();
                  setLogoutError(false);
                } catch {
                  setLogoutError(true);
                }
              }}
            >
              로그아웃
            </button>
          )}
        </div>
      </header>
      <section id='top' ref={hero} tabIndex={-1} className={styles.hero}>
        <div className={styles.scene} aria-hidden='true'>
          {canRender && (
            <SceneBoundary fallback={null}>
              <Suspense fallback={null}>
                <LandingScene />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        <div className={styles.heroCopy}>
          <span className={styles.roomCount}>
            <span className={styles.liveDot} />
            지금 열린 면접방 12개
          </span>
          <h1 className={styles.headline}>실수는 여기서, 합격은 실전에서</h1>
          <p className={styles.heroDescription}>
            아바타로 보는 모의면접 MOING에서 연습하고 취뽀하자!
          </p>
          <div className={styles.heroActions}>
            <Link
              className={button({ variant: 'secondary', size: 'large' })}
              to={interviewPaths.lobbyHome}
            >
              둘러보기
            </Link>
            <Link
              className={button({ variant: 'dark', size: 'large' })}
              to={entryTo}
            >
              {labels.enter}
            </Link>
          </div>
          {email && (
            <p className={styles.heroNote} role='status'>
              {email} 계정으로 로그인했어요.
            </p>
          )}
        </div>
        <a href='#how-it-works' className={styles.scrollHint}>
          서비스 소개
          <span className={styles.mouse} aria-hidden='true' />
          <IconChevronDownLine size={14} aria-hidden='true' />
        </a>
      </section>
      {pastHero && (
        <a
          href='#top'
          className={styles.backToTop}
          aria-label='맨 위로 이동'
          title='맨 위로 이동'
        >
          <IconArrowUpLine size={22} aria-hidden='true' />
        </a>
      )}
    </>
  );
}
