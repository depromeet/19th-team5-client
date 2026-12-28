import { Component, type ReactNode, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { ErrorPage } from '@/pages/error/ErrorPage';
import { isPageError, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { Button } from './Button';
import { Glyph } from './Glyph';
import { GNB } from './GNB';
import * as styles from './PageBoundary.css';

function RecoveryHeader() {
  const email = useAuthStore((s) => s.email);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (!email)
    return (
      <GNB
        variant='landing'
        labels={gnbLabels.landing}
        aboutHref='/#service'
        loginTo='/login'
      />
    );
  return (
    <GNB
      variant='member'
      labels={gnbLabels.member}
      activePage={
        pathname.startsWith(myPagePaths.profile)
          ? 'myPage'
          : pathname === reservationPaths.notifications
            ? 'notifications'
            : pathname.startsWith('/lobby')
              ? 'lobby'
              : null
      }
      lobbyTo='/lobby'
      myPageTo={myPagePaths.profile}
      notificationsTo={reservationPaths.notifications}
      onBookInterview={() => navigate(reservationPaths.booking)}
    />
  );
}

type Props = { children: ReactNode; locationKey: string };

class PageContent extends Component<Props> {
  state: { failed: boolean; locationKey: string; status?: number } = {
    failed: false,
    locationKey: this.props.locationKey,
  };

  static getDerivedStateFromProps(
    props: Props,
    state: { locationKey: string },
  ) {
    return props.locationKey === state.locationKey
      ? null
      : { locationKey: props.locationKey, failed: false };
  }

  static getDerivedStateFromError(error: unknown) {
    // 쿼리 이외의 렌더링 오류는 상위 라우터가 처리한다.
    const { status } = getApiErrorInfo(error);
    if (
      !queryClient
        .getQueryCache()
        .getAll()
        .some((q) => q.state.error === error)
    )
      throw error;
    return { failed: true, status };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <PageFailure
        status={this.state.status}
        retry={() => this.setState({ failed: false })}
      />
    );
  }
}

function PageFailure({
  status,
  retry,
}: {
  status?: number;
  retry: () => void;
}) {
  useEffect(() => {
    // 중첩 라우트가 늦게 마운트돼도 이전 조회 오류를 다시 던지지 않도록 한다.
    queryClient.removeQueries({
      type: 'inactive',
      predicate: (q) =>
        q.state.status === 'error' && isPageError(q.state.error, q.state.data),
    });
  }, []);
  if (status === 403 || status === 404) return <ErrorPage reason={status} />;
  return (
    <>
      <RecoveryHeader />
      <main className={styles.content}>
        <section role='alert' className={styles.card}>
          <Glyph name='insufficientEvidence' color='violet' tile />
          <h1 className={styles.title}>페이지를 불러오지 못했어요</h1>
          <p className={styles.description}>잠시 후 다시 시도해 주세요.</p>
          <Button size='large' onClick={retry}>
            다시 시도
          </Button>
        </section>
      </main>
    </>
  );
}

export function PageBoundary() {
  const { key } = useLocation();
  return (
    <PageContent locationKey={key}>
      <Outlet />
    </PageContent>
  );
}
