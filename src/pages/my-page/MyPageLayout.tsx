import { NavLink, Outlet, useMatch, useNavigate } from 'react-router';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { AccountAction } from './components/AccountAction';
import * as styles from './MyPage.css';

const tabs = [
  ['내 정보', myPagePaths.profile],
  ['면접 기록', myPagePaths.records],
  ['면접 스케줄', myPagePaths.schedule],
  ['내 질문 보관함', myPagePaths.questions],
] as const;

export function MyPageLayout() {
  const balance = useTicketBalance();
  const navigate = useNavigate();
  const detail = useMatch('/my-page/records/:recordId');

  return (
    <div className={styles.page}>
      <GNB
        className={styles.header}
        variant='member'
        labels={gnbLabels.member}
        activePage='myPage'
        lobbyTo='/lobby'
        myPageTo={myPagePaths.profile}
        notificationsTo={reservationPaths.notifications}
        ticketCount={balance}
        onBookInterview={() => navigate(reservationPaths.booking)}
      />
      <main className={styles.layout} data-detail={Boolean(detail)}>
        {!detail && (
          <div className={styles.sidebar}>
            <nav className={styles.navigation} aria-label='마이페이지 메뉴'>
              {tabs.map(([label, path]) => (
                <NavLink className={styles.navLink} end to={path} key={path}>
                  {label}
                </NavLink>
              ))}
            </nav>
            <AccountAction action='logout' />
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
