import { NavLink, Outlet, useMatch, useNavigate } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { useReservationStore } from '@/stores/reservation/reservationStore';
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
  const { notices } = useReservationSchedule();
  const tickets = useReservationStore((state) => state.tickets);
  const readIds = useReservationStore((state) => state.readNoticeIds);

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
        ticketCount={offlineAuth ? tickets : balance}
        hasUnreadNotifications={notices.some(({ id }) => !readIds.includes(id))}
        onBookInterview={() =>
          navigate(
            offlineAuth ? reservationPaths.rooms : reservationPaths.booking,
          )
        }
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
