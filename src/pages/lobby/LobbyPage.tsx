import { useCallback, useState, useSyncExternalStore } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { GNB } from '@/components/common/GNB';
import { QuestionSheetOverlay } from '@/components/question-sheet/QuestionSheetOverlay';
import { InterviewPass } from '@/components/reservation/InterviewPass';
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
import { isDemoRoom } from '@/constants/demoRoom';
import { characterKinds } from '@/constants/space/characterModels';
import { shortcuts } from '@/constants/space/shortcuts';
import {
  useCurrentMemberQuery,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { useSignupProgress } from '@/hooks/signup/useSignupProgress';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import { candidates } from '@/mocks/question-sheet/candidates';
import { myAvatar } from '@/mocks/waiting-room/participants';
import * as bookingStyles from '@/pages/reservation/ReservationLayout.css';
import type { TutorialStage } from '@/pages/tutorial/TutorialPage';
import { useAuthStore } from '@/stores/authStore';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import { visuallyHidden } from '@/styles/a11y.css';
import {
  canPrepareQuestions,
  formatRoomTime,
  preparationLeadTime,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import {
  createScreenAnchor,
  type ScreenAnchor,
} from '@/utils/space/screenAnchor';
import { secondsBetween } from '@/utils/time';
import { BookedInterviewCard } from './components/BookedInterviewCard';
import { EmptyInterviewCard } from './components/EmptyInterviewCard';
import { KioskPrompt } from './components/KioskPrompt';
import {
  type LobbyInteractable,
  type LobbyLocation,
  LobbyScene,
} from './components/LobbyScene';
import { LobbyTutorial } from './components/LobbyTutorial';
import { MemberInterviewFloat } from './components/MemberInterviewFloat';
import { NoticeCard } from './components/NoticeCard';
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
  if (pathname !== interviewPaths.tutorial && stage !== 'hub') setStage('hub');

  return (
    <>
      {stage === 'hub' && <Lobby />}
      <Outlet context={{ stage, setStage }} />
    </>
  );
}

function Lobby() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = useAuthStore((state) => state.email);
  const { now, upcoming, notices } = useReservationSchedule();
  const memberQuery = useCurrentMemberQuery();
  const member = memberQuery.data;
  const signup = useSignupProgress(offlineAuth ? email : null);
  const nickname = offlineAuth ? signup.data?.pass?.nickname : member?.nickname;
  const balance = member?.ticketBalance;
  const apiBookings = useMemberReservations();
  // 재시도 중에도 팝업을 유지하고, 이전 조회 결과가 있으면 캐릭터를 그대로 둔다.
  const failedQueries = [memberQuery, apiBookings].filter(
    (query) => query.isFetched && query.data === undefined,
  );
  const showRetry =
    location.pathname === interviewPaths.lobbyHome && failedQueries.length > 0;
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
  const tickets = useReservationStore((state) => state.tickets);
  const rooms = useReservationStore((state) => state.rooms);
  const reservations = useReservationStore((state) => state.reservations);
  const room = rooms.find(
    (item) => item.id === location.state?.confirmedRoomId,
  );
  const booking =
    offlineAuth && reservations.find((item) => item.roomId === room?.id);
  const next = upcoming[0];
  const role =
    nextBooking?.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee';
  const avatar = member?.avatarId === 2 ? 'girl' : 'boy';
  const playerKind = offlineAuth
    ? characterKinds[next?.role ?? 'interviewee'][myAvatar]
    : email && (!member || !apiBookings.data)
      ? null
      : characterKinds[role][avatar];
  const sheetRoomId = new URLSearchParams(location.search).get('questionSheet');
  const sheet =
    offlineAuth &&
    upcoming.find(
      (item) =>
        item.room.id === sheetRoomId &&
        canPrepareQuestions(item.role, item.room.startsAt, now),
    );
  const readNoticeIds = useReservationStore((state) => state.readNoticeIds);
  const readNotices = useReservationStore((state) => state.readNotices);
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
  const notice =
    offlineAuth && notices.find((item) => !readNoticeIds.includes(item.id));
  const preview =
    location.pathname === interviewPaths.tutorial &&
    !location.state?.fromPracticeRoom;
  const bookingOpen = location.pathname === '/lobby/booking';
  const [completedTourEmail, setCompletedTourEmail] = useState<string | null>(
    null,
  );
  // 튜토리얼 완료·건너뛰기에서는 안내를 열고, 일반 로비 입장은 계정별 최초 한 번만 안내한다.
  const showTour =
    !!email &&
    location.pathname === interviewPaths.lobbyHome &&
    !booking &&
    !sheet &&
    !location.state?.fromPracticeRoom &&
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
  const openRooms = () =>
    !offlineAuth
      ? navigate('/lobby/booking')
      : navigate(reservationPaths.rooms);
  // 출입증·질문지·튜토리얼이 떠 있는 동안에는 로비 이동과 상호작용을 막는다.
  const isLobbyFocused =
    !showRetry &&
    !showTour &&
    !booking &&
    !sheet &&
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
              className={offlineAuth ? undefined : styles.memberHeader}
              labels={gnbLabels.member}
              lobbyTo='/lobby'
              myPageTo={myPagePaths.profile}
              notificationsTo={reservationPaths.notifications}
              ticketCount={offlineAuth ? tickets : balance}
              hasUnreadNotifications={Boolean(notice)}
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
            playerKind={playerKind}
            playerAnchor={playerAnchor}
            canMove={isLobbyFocused}
            onNearbyChange={updateNearby}
            kioskAnchor={kioskAnchor}
          />
        }
      >
        {!preview && (
          <>
            <h1 className={visuallyHidden}>{inPowder ? '파우더룸' : '로비'}</h1>
            {!inPowder &&
              playerKind &&
              !(offlineAuth && email && signup.isPending) && (
                <ScreenAnchored
                  anchor={playerAnchor}
                  fallbackClassName={styles.hiddenDoor}
                >
                  <span className={styles.nameplate}>
                    {nickname || '게스트'}
                  </span>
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
              nearby !== 'powder' &&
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
                    disabled={nearby !== 'practice'}
                    onClick={openPractice}
                  />
                </ScreenAnchored>
              ))}
            {isLobbyFocused &&
              showLobbyPrompts &&
              (hasTouch ? nearby === 'powder' : nearby !== 'practice') && (
                <ScreenAnchored
                  {...promptPosition('powder', doorAnchor)}
                  fallbackClassName={styles.hiddenDoor}
                  inset={{ top: 24, right: 24, bottom: 104, left: 24 }}
                >
                  <InteractionPrompt
                    shortcut={shortcuts.interact}
                    label='파우더룸'
                    disabled={nearby !== 'powder'}
                    onClick={changeRoom}
                  />
                </ScreenAnchored>
              )}
            {showLobbyPrompts &&
              (showTour || (isLobbyFocused && (!hasTouch || isNearKiosk))) && (
                <KioskPrompt
                  {...promptPosition('kiosk', kioskAnchor)}
                  isNear={isNearKiosk}
                  onUse={openRooms}
                />
              )}
            <div className={styles.interviewCards}>
              {notice && (
                <NoticeCard
                  className={styles.notice}
                  time={notice.reminderTime ?? notice.label}
                  title={notice.title}
                  description={
                    notice.action === '질문지 작성'
                      ? '대기실이 열리기 전까지 질문을 만들어 두세요.'
                      : notice.detail
                  }
                  onClose={() => void readNotices([notice.id])}
                  actionInTitle={
                    notice.action === '질문지 작성' ||
                    Boolean(notice.reminderTime)
                  }
                  actionLabel={notice.action}
                  onAction={() => {
                    void readNotices([notice.id]);
                    navigate(notice.to);
                  }}
                />
              )}
              {!offlineAuth || showTour ? null : next ? (
                <BookedInterviewCard
                  key={next.room.id}
                  room={next.room}
                  role={next.role}
                  now={now}
                />
              ) : (
                <EmptyInterviewCard
                  className={styles.upcoming}
                  bookingTo={reservationPaths.rooms}
                  reservationsTo={email ? reservationPaths.mine : undefined}
                />
              )}
            </div>
            {(!offlineAuth || showTour) && (
              <MemberInterviewFloat
                key={email ?? 'guest'}
                booking={nextBooking}
                now={now}
                loading={!!email && apiBookings.isPending}
                failed={apiBookings.isError}
                retry={() => void apiBookings.refetch()}
                book={openRooms}
              />
            )}
            <WorldChatBar className={styles.worldChat} />
          </>
        )}
      </SpaceShell>
      {showRetry ? (
        <Dialog isOpen>
          <Dialog.Header>캐릭터를 불러오지 못했어요</Dialog.Header>
          <Dialog.Description>
            회원 정보나 예약 내역을 확인할 수 없어요. 잠시 후 다시 시도해
            주세요.
          </Dialog.Description>
          <Dialog.Footer>
            <Button
              variant='dark'
              size='large'
              display='block'
              disabled={failedQueries.some((query) => query.isFetching)}
              onClick={() => {
                for (const query of failedQueries) void query.refetch();
              }}
            >
              다시 시도
            </Button>
          </Dialog.Footer>
        </Dialog>
      ) : (
        showTour && <LobbyTutorial close={finishLobbyTutorial} />
      )}
      {sheet && (
        <QuestionSheetOverlay
          isOpen
          key={sheet.room.id}
          interviewId={sheet.room.id}
          candidates={candidates}
          closesAt={sheet.room.startsAt - waitingRoomLeadTime}
          timerLabel='대기실 입장까지'
          remainingSeconds={secondsBetween(
            now,
            sheet.room.startsAt - waitingRoomLeadTime,
          )}
          exitLabel='로비로 나가기'
          finishDescription='면접 시작 15분 전, 대기실이 열리기 전까지 수정하거나 추가할 수 있어요.'
          onClose={() => navigate('/lobby', { replace: true })}
        />
      )}
      {room && booking && (
        <Dialog
          isOpen
          className={bookingStyles.dialog}
          onCancel={returnToLobby}
        >
          <Dialog.Header>면접 예약이 완료됐어요</Dialog.Header>
          <Dialog.Description>
            예약하고 오지 않으면 노쇼 경고가 쌓여요. 2회면 이용이 제한돼요.
          </Dialog.Description>
          <Dialog.Body className={bookingStyles.stack}>
            <InterviewPass room={room} role={booking.role} />
            <div className={bookingStyles.info}>
              <strong>남은 면접권 {tickets}장</strong>
              <span>
                취소·변경 ·{' '}
                {formatRoomTime(room.startsAt - preparationLeadTime)} 전까지
              </span>
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            <Button
              display='block'
              variant='secondary'
              onClick={() => navigate(reservationPaths.mine, { replace: true })}
            >
              내 예약 보기
            </Button>
            <Button display='block' onClick={returnToLobby}>
              로비로 가기
            </Button>
          </Dialog.Footer>
        </Dialog>
      )}
    </>
  );
}
