import { Outlet, useLocation, useNavigate } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import * as styles from './ReservationLayout.css';

export function ReservationLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const balance = useTicketBalance();
  const tickets = useReservationStore((state) => state.tickets);
  const { notices } = useReservationSchedule();
  const readIds = useReservationStore((state) => state.readNoticeIds);
  return (
    <div className={styles.page}>
      <GNB
        variant='member'
        labels={gnbLabels.member}
        ticketCount={offlineAuth ? tickets : balance}
        hasUnreadNotifications={notices.some(
          (notice) => !readIds.includes(notice.id),
        )}
        lobbyTo='/lobby'
        myPageTo={myPagePaths.profile}
        notificationsTo={reservationPaths.notifications}
        activePage={
          pathname === reservationPaths.notifications ? 'notifications' : null
        }
        onBookInterview={() =>
          navigate(
            offlineAuth ? reservationPaths.rooms : reservationPaths.booking,
          )
        }
      />
      <main className={styles.main}>
        <Outlet context={notices} />
      </main>
    </div>
  );
}
