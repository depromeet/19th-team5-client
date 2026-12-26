import { Outlet, useLocation, useNavigate } from 'react-router';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import * as styles from './ReservationLayout.css';

export function ReservationLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const balance = useTicketBalance();
  return (
    <div className={styles.page}>
      <GNB
        variant='member'
        labels={gnbLabels.member}
        ticketCount={balance}
        lobbyTo='/lobby'
        myPageTo={myPagePaths.profile}
        notificationsTo={reservationPaths.notifications}
        activePage={
          pathname === reservationPaths.notifications ? 'notifications' : null
        }
        onBookInterview={() => navigate(reservationPaths.booking)}
      />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
