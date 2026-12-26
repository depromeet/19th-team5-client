import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { GNB } from '@/components/common/GNB';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
  signupPaths,
} from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { shortcuts } from '@/constants/space/shortcuts';
import { useNow } from '@/hooks/common/useNow';
import {
  useCurrentMember,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { KioskPrompt } from './components/KioskPrompt';
import { LobbyBooking } from './components/LobbyBooking';
import { type LobbyInteractable, LobbyScene } from './components/LobbyScene';
import { LobbyTutorial } from './components/LobbyTutorial';
import { MemberInterviewFloat } from './components/MemberInterviewFloat';
import { WorldChatBar } from './components/WorldChatBar';
import * as styles from './LobbyPage.css';
import {
  hasCompletedLobbyTutorial,
  markLobbyTutorialCompleted,
} from './lobbyTutorialEntry';

export function LobbyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = useAuthStore((state) => state.email);
  const now = useNow();
  const member = useCurrentMember();
  const balance = member?.ticketBalance;
  const apiBookings = useMemberReservations();
  const reserved = apiBookings.data?.filter(
    (item) => item.status === 'RESERVED',
  );
  const nextBooking =
    reserved
      ?.sort(
        (a, b) => Date.parse(a.room.startsAt) - Date.parse(b.room.startsAt),
      )
      .find(
        (item) =>
          !isDemoRoom(item.room.id) && Date.parse(item.room.endsAt) > now,
      ) ?? reserved?.find((item) => isDemoRoom(item.room.id));
  const [nearby, setNearby] = useState<LobbyInteractable | null>(null);
  // 3D 씬이 키오스크 위 화면 좌표를 알려주면, 키오스크 사용 안내를 그 위에 띄운다.
  const [kioskAnchor] = useState(createScreenAnchor);
  const bookingOpen = location.pathname === reservationPaths.booking;
  const [completedTourEmail, setCompletedTourEmail] = useState<string | null>(
    null,
  );
  // 튜토리얼 완료·건너뛰기에서는 안내를 열고, 일반 로비 입장은 계정별 최초 한 번만 안내한다.
  const showTour =
    !!email &&
    location.pathname === interviewPaths.lobbyHome &&
    completedTourEmail !== email &&
    (location.state?.lobbyTutorial === true ||
      !hasCompletedLobbyTutorial(email));
  const returnToLobby = () =>
    navigate('/lobby', { replace: true, state: null });
  const finishLobbyTutorial = () => {
    if (email) {
      setCompletedTourEmail(email);
      markLobbyTutorialCompleted(email);
    }
    returnToLobby();
  };
  const openRooms = () => navigate(reservationPaths.booking);
  const isLobbyFocused =
    !showTour && !bookingOpen && location.pathname !== interviewPaths.tutorial;
  const isNearKiosk = nearby === 'kiosk';
  useKeyboardShortcut(
    shortcuts.interact,
    openRooms,
    isLobbyFocused && isNearKiosk,
  );
  return (
    <>
      <SpaceShell
        header={
          email ? (
            <GNB
              variant='member'
              className={styles.memberHeader}
              labels={gnbLabels.member}
              lobbyTo='/lobby'
              myPageTo={myPagePaths.profile}
              notificationsTo={reservationPaths.notifications}
              ticketCount={balance}
              onBookInterview={openRooms}
            />
          ) : (
            <GNB
              variant='guest'
              labels={gnbLabels.guest}
              lobbyTo='/lobby'
              aboutTo='/#service'
              onLogin={() => navigate('/login')}
              onEnter={() => navigate(signupPaths.account)}
            />
          )
        }
        scene={
          <LobbyScene
            role={
              nextBooking?.role === 'INTERVIEWER'
                ? 'interviewer'
                : 'interviewee'
            }
            avatar={member?.avatarId === 2 ? 'girl' : 'boy'}
            canMove={isLobbyFocused}
            onNearbyChange={setNearby}
            kioskAnchor={kioskAnchor}
          />
        }
      >
        <h1 className={visuallyHidden}>로비</h1>
        {(isLobbyFocused || showTour) && (
          <KioskPrompt
            anchor={kioskAnchor}
            isNear={isNearKiosk}
            onUse={openRooms}
          />
        )}
        <MemberInterviewFloat
          key={email ?? 'guest'}
          booking={nextBooking}
          now={now}
          loading={!!email && apiBookings.isPending}
          failed={apiBookings.isError}
          retry={() => void apiBookings.refetch()}
          book={openRooms}
        />
        <WorldChatBar className={styles.worldChat} />
      </SpaceShell>
      {showTour && <LobbyTutorial close={finishLobbyTutorial} />}
      {bookingOpen && email && <LobbyBooking close={returnToLobby} />}
    </>
  );
}
