import { IconChevronDownLine } from '@karrotmarket/react-monochrome-icon';
import { lazy, Suspense, useState } from 'react';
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
  const [canRender] = useState(canRenderSpaceScene);
  const labels = gnbLabels.landing;

  return (
    <>
      <GNB
        variant='landing'
        labels={labels}
        className={styles.header}
        aboutHref='#service'
        loginTo='/login'
      />
      <section id='top' tabIndex={-1} className={styles.hero}>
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
          <h1 className={styles.headline}>
            <span>면접 스터디, 구하지 말고 예약하세요</span>
          </h1>
          <p className={styles.heroDescription}>
            3D 아바타로 연습하는 모의면접, MOING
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
    </>
  );
}
