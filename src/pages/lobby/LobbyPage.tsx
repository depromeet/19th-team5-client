import { useCallback, useState, useSyncExternalStore } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { GNB } from '@/components/common/GNB';
import { RetryToast } from '@/components/common/RetryToast';
import { Toast } from '@/components/common/Toast';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { ScreenAnchored } from '@/components/space/ScreenAnchored';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
  signupPaths,
} from '@/constants/common/paths';
import { characterKinds } from '@/constants/space/characterModels';
import { shortcuts } from '@/constants/space/shortcuts';
import { useNow } from '@/hooks/common/useNow';
import { useLobbyConnection } from '@/hooks/lobby/useLobbyConnection';
import {
  useCurrentMemberQuery,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type { TutorialStage } from '@/pages/tutorial/TutorialPage';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import { activeMemberBookings } from '@/utils/memberBooking';
import {
  createScreenAnchor,
  type ScreenAnchor,
} from '@/utils/space/screenAnchor';
import { KioskPrompt } from './components/KioskPrompt';
import {
  type LobbyInteractable,
  type LobbyLocation,
  LobbyScene,
} from './components/LobbyScene';
import { LobbyTutorial } from './components/LobbyTutorial';
import { MemberInterviewFloat } from './components/MemberInterviewFloat';
import { WorldChatBar } from './components/WorldChatBar';
import * as styles from './LobbyPage.css';

import {
  hasCompletedLobbyTutorial,
  markLobbyTutorialCompleted,
} from './lobbyTutorialEntry';

// 같은 로비 위에서 팝업만 바꾼다. 연습을 시작해 다른 공간으로 갈 때만 로비를 내린다.
export function LobbyPage() {
  const { pathname } = useLocation();
  const [stage, setStage] = useState<TutorialStage>('hub');
  // 튜토리얼과 로비가 공유하는 일회성 요청은 뒤로가기 기록에 남기지 않는다.
  const [tourRequested, setTourRequested] = useState(false);
  if (pathname !== interviewPaths.tutorial && stage !== 'hub') setStage('hub');

  return (
    <>
      {stage === 'hub' && (
        <Lobby
          tourRequested={tourRequested}
          onTourEnd={() => setTourRequested(false)}
        />
      )}
      <Outlet
        context={{
          stage,
          setStage,
          requestLobbyTour: () => setTourRequested(true),
        }}
      />
    </>
  );
}

function Lobby({
  tourRequested,
  onTourEnd,
}: {
  tourRequested: boolean;
  onTourEnd: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const email = useAuthStore((state) => state.email);
  const now = useNow();
  const memberQuery = useCurrentMemberQuery();
  const member = memberQuery.data;
  const nickname = member?.nickname;
  const balance = member?.ticketBalance;
  const apiBookings = useMemberReservations(true);
  // 최초 조회와 갱신 실패를 한 번만 알리고, 이전 조회 결과가 있으면 그대로 둔다.
  const failedQueries = [memberQuery, apiBookings].filter(
    (query) => query.isError || (query.isFetched && query.data === undefined),
  );
  const showRetry =
    location.pathname === interviewPaths.lobbyHome && failedQueries.length > 0;
  const bookings = activeMemberBookings(apiBookings.data ?? [], now);
  const nextBooking = bookings[0];
  const role =
    nextBooking?.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee';
  const avatar = member?.avatarId === 2 ? 'girl' : 'boy';
  const playerKind =
    email && (!member || !apiBookings.data)
      ? null
      : characterKinds[role][avatar];
  const missingCharacter = showRetry && !playerKind;
  const [nearby, setNearby] = useState<LobbyInteractable | null>(null);
  // 이동 중에는 로비를 다시 렌더링하지 않고 이름표와 안내의 화면 좌표만 갱신한다.
  const [playerAnchor] = useState(createScreenAnchor);
  const [kioskAnchor] = useState(createScreenAnchor);
  const [doorAnchor] = useState(createScreenAnchor);
  const [practiceAnchor] = useState(createScreenAnchor);
  const updateNearby = useCallback(
    (target: LobbyInteractable, near: boolean) => {
      setNearby((current) => {
        if (near) return target;
        return current === target ? null : current;
      });
    },
    [],
  );
  const [place, setPlace] = useState<LobbyLocation>(
    location.state?.fromPracticeRoom ? 'practiceDoor' : 'entrance',
  );
  const inPowder = place === 'powder';
  function changeRoom() {
    setNearby(null);
    setPlace(inPowder ? 'powderDoor' : 'powder');
  }
  const preview =
    location.pathname === interviewPaths.tutorial &&
    !location.state?.fromPracticeRoom;
  const bookingOpen = location.pathname === reservationPaths.booking;
  const [completedTourEmail, setCompletedTourEmail] = useState<string | null>(
    null,
  );
  // 튜토리얼 완료·건너뛰기에서는 안내를 열고, 일반 로비 입장은 계정별 최초 한 번만 안내한다.
  const showTour =
    !!email &&
    location.pathname === interviewPaths.lobbyHome &&
    !location.state?.fromPracticeRoom &&
    (tourRequested ||
      (completedTourEmail !== email && !hasCompletedLobbyTutorial(email)));
  const finishLobbyTutorial = () => {
    if (email) {
      setCompletedTourEmail(email);
      markLobbyTutorialCompleted(email);
    }
    onTourEnd();
  };
  const openRooms = () => navigate(reservationPaths.booking);
  // 3D 장면과 따로 로비에 연결해, 장면을 그리지 못해도 채팅은 쓸 수 있다.
  const online = !!email && !!member && !!playerKind && !preview && !inPowder;
  const connection = useLobbyConnection(online);
  // 팝업이나 튜토리얼이 떠 있는 동안에는 로비 이동과 상호작용을 막는다.
  const isLobbyFocused =
    !missingCharacter &&
    !showTour &&
    !bookingOpen &&
    location.pathname !== interviewPaths.tutorial;
  // 첫 프레임에 세 안내의 위치가 함께 계산된다. 3D를 쓸 수 없으면 대체 버튼을 바로 연다.
  const hasPosition = useSyncExternalStore(
    kioskAnchor.subscribe,
    () => kioskAnchor.get() !== null,
  );
  const showLobbyPrompts = !inPowder && (hasPosition || nearby === 'fallback');
  const isNearKiosk =
    !inPowder && (nearby === 'kiosk' || nearby === 'fallback');
  // 활성 안내는 머리 위 24px에 놓인 이름표(44px)와 8px 간격을 둔다.
  function promptPosition(target: LobbyInteractable, anchor: ScreenAnchor) {
    return nearby === target
      ? { anchor: playerAnchor, gap: 24 + 44 + 8 }
      : { anchor };
  }
  const hasTouch = navigator.maxTouchPoints > 0;
  const openPractice = () =>
    navigate(interviewPaths.tutorial, { state: { fromPracticeRoom: true } });
  useKeyboardShortcut(
    shortcuts.interact,
    openPractice,
    isLobbyFocused && !inPowder && nearby === 'practice',
  );
  useKeyboardShortcut(
    shortcuts.interact,
    changeRoom,
    isLobbyFocused && (inPowder || nearby === 'powder'),
  );
  useKeyboardShortcut(
    shortcuts.interact,
    openRooms,
    isLobbyFocused && isNearKiosk,
  );
  return (
    <>
      <SpaceShell
        header={
          preview ? null : email ? (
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
            location={place}
            doorAnchor={doorAnchor}
            practiceAnchor={practiceAnchor}
            connection={online ? connection : null}
            playerKind={playerKind}
            playerAnchor={playerAnchor}
            canMove={isLobbyFocused}
            onNearbyChange={updateNearby}
            kioskAnchor={kioskAnchor}
          />
        }
      >
        {nearby === 'fallback' && !showRetry && (
          <Toast role='status' className={styles.sceneError}>
            3D 로비를 표시할 수 없어요. 면접방 예약은 계속 이용할 수 있어요.
          </Toast>
        )}
        {!preview && (
          <>
            <h1 className={visuallyHidden}>{inPowder ? '파우더룸' : '로비'}</h1>
            {!inPowder && playerKind && (
              <ScreenAnchored
                anchor={playerAnchor}
                fallbackClassName={styles.hiddenDoor}
              >
                <span className={styles.nameplate}>{nickname || '게스트'}</span>
              </ScreenAnchored>
            )}
            {isLobbyFocused && inPowder && (
              <InteractionPrompt
                className={styles.exitPowder}
                shortcut={shortcuts.interact}
                label='로비로 돌아가기'
                onClick={changeRoom}
              />
            )}
            {isLobbyFocused &&
              showLobbyPrompts &&
              (nearby === 'practice' ||
                nearby === 'fallback' ||
                (hasTouch && nearby !== 'powder')) &&
              (nearby === 'fallback' || hasTouch ? (
                <Button
                  className={styles.practiceButton}
                  variant='dark'
                  size='small'
                  onClick={openPractice}
                >
                  면접 연습장
                </Button>
              ) : (
                <ScreenAnchored
                  {...promptPosition('practice', practiceAnchor)}
                  fallbackClassName={styles.hiddenDoor}
                  inset={{ top: 24, right: 24, bottom: 104, left: 24 }}
                >
                  <InteractionPrompt
                    shortcut={shortcuts.interact}
                    label='면접 연습장'
                    onClick={openPractice}
                  />
                </ScreenAnchored>
              ))}
            {isLobbyFocused && showLobbyPrompts && nearby === 'powder' && (
              <ScreenAnchored
                {...promptPosition('powder', doorAnchor)}
                fallbackClassName={styles.hiddenDoor}
                inset={{ top: 24, right: 24, bottom: 104, left: 24 }}
              >
                <InteractionPrompt
                  shortcut={shortcuts.interact}
                  label='파우더룸'
                  onClick={changeRoom}
                />
              </ScreenAnchored>
            )}
            {showLobbyPrompts &&
              (showTour || (isLobbyFocused && isNearKiosk)) && (
                <KioskPrompt
                  {...promptPosition('kiosk', kioskAnchor)}
                  isNear={isNearKiosk}
                  onUse={openRooms}
                />
              )}
            {!missingCharacter && (
              <MemberInterviewFloat
                key={email ?? 'guest'}
                booking={bookings.find(
                  (booking) => booking.status !== 'ATTENDED',
                )}
                now={now}
                loading={!!email && apiBookings.isPending}
                book={openRooms}
              />
            )}
            {!inPowder && (
              <WorldChatBar
                className={styles.worldChat}
                connection={email ? connection : null}
                onLogin={() => navigate('/login')}
              />
            )}
          </>
        )}
      </SpaceShell>
      {showRetry ? (
        <RetryToast
          message={
            missingCharacter
              ? '캐릭터를 불러오지 못했어요.'
              : '회원 정보나 예약 내역을 확인할 수 없어요.'
          }
          onRetry={() =>
            Promise.all(failedQueries.map((query) => query.refetch()))
          }
        />
      ) : (
        showTour && <LobbyTutorial close={finishLobbyTutorial} />
      )}
    </>
  );
}
