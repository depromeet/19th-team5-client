import { Link, Navigate, ScrollRestoration } from 'react-router';
import { interviewPaths } from '@/constants/common/paths';
import { useAuthStore } from '@/stores/authStore';
import { InterviewFeatures } from './components/InterviewFeatures';
import { InterviewSteps } from './components/InterviewSteps';
import { LandingFaq } from './components/LandingFaq';
import { LandingHero } from './components/LandingHero';
import { PeerInterviews } from './components/PeerInterviews';
import { ServiceOverview } from './components/ServiceOverview';
import * as styles from './HomePage.css';
import { useSectionScroll } from './useSectionScroll';

export function HomePage() {
  const email = useAuthStore((state) => state.email);
  return email !== null ? (
    <Navigate to={interviewPaths.lobbyHome} replace />
  ) : (
    <LandingPage />
  );
}

function LandingPage() {
  const pageRef = useSectionScroll();

  return (
    <main ref={pageRef} className={styles.page}>
      <title>MOING | 아바타 모의면접</title>
      <ScrollRestoration />
      <LandingHero />
      <div id='how-it-works'>
        <ServiceOverview />
        <InterviewSteps />
        <PeerInterviews />
        <InterviewFeatures />
        <LandingFaq />
        <section className={styles.lastInvitation}>
          <h2 className={styles.title}>매일 아침 8시, 면접장에서 만나요</h2>
          <p className={styles.invitationDescription}>
            매일 오전 8시에 새로운 면접장이 열려요
            <span className={styles.divider} aria-hidden='true' />
            가입하면 면접권 2장을 드려요
          </p>
          <Link className={styles.invitationLink} to='/login'>
            면접하러 가기
          </Link>
        </section>
      </div>
    </main>
  );
}
