import {
  IconArrowUpLine,
  IconChevronDownLine,
} from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { GNB } from '@/components/common/GNB';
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

export function LandingHero() {
  const hero = useRef<HTMLElement>(null);
  const [canRender] = useState(canRenderSpaceScene);
  const [pastHero, setPastHero] = useState(false);
  const labels = gnbLabels.landing;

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
        aboutHref='#service'
        loginTo='/login'
      />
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
          <Link className={styles.lobbyLink} to={interviewPaths.lobbyHome}>
            로비 둘러보기
          </Link>
        </div>
        <a href='#how-it-works' className={styles.scrollHint}>
          {labels.about}
          <span className={styles.mouse} aria-hidden='true' />
          <IconChevronDownLine size={16} aria-hidden='true' />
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
