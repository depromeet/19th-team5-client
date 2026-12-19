import {
  IconArrowUpLine,
  IconChevronDownLine,
} from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { authApi } from '@/apis/authApi';
import { button } from '@/components/common/Button.css';
import { GNB } from '@/components/common/GNB';
import { Toast } from '@/components/common/Toast';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { interviewPaths } from '@/constants/common/paths';
import { canRenderSpaceScene } from '@/utils/space/webgl';
import * as styles from './LandingHero.css';

const LandingScene = lazy(() =>
  import('./LandingScene').then(({ LandingScene }) => ({
    default: LandingScene,
  })),
);

type LandingHeroProps = {
  email: string | null;
  entryTo: string;
};

export function LandingHero({ email, entryTo }: LandingHeroProps) {
  const hero = useRef<HTMLElement>(null);
  const [canRender] = useState(canRenderSpaceScene);
  const [pastHero, setPastHero] = useState(false);
  // 실패할 때마다 값이 바뀌어 토스트를 새로 띄우고 닫힘 타이머를 다시 잰다.
  const [logoutFailure, setLogoutFailure] = useState(0);
  const labels = gnbLabels.landing;

  async function handleLogout() {
    try {
      await authApi.logout();
      setLogoutFailure(0);
    } catch {
      setLogoutFailure((count) => count + 1);
    }
  }

  useEffect(() => {
    if (!logoutFailure) return;
    const timeout = window.setTimeout(() => setLogoutFailure(0), 2500);
    return () => window.clearTimeout(timeout);
  }, [logoutFailure]);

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
      <GNB
        variant='landing'
        labels={labels}
        className={pastHero ? styles.scrolledHeader : styles.header}
        homeTo={email ? interviewPaths.lobbyHome : '/'}
        aboutHref='#service'
        signedIn={email !== null}
        loginTo='/login'
        onLogout={handleLogout}
      />
      {logoutFailure > 0 && (
        <Toast key={logoutFailure} role='alert' className={styles.logoutToast}>
          로그아웃하지 못했어요. 다시 시도해 주세요.
        </Toast>
      )}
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
              {gnbLabels.guest.enter}
            </Link>
          </div>
          {email && (
            <p className={styles.heroNote} role='status'>
              {email} 계정으로 로그인했어요.
            </p>
          )}
        </div>
        <a href='#how-it-works' className={styles.scrollHint}>
          {labels.about}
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
