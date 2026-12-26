import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { GNB } from '@/components/common/GNB';
import { QuestionSheetOverlay } from '@/components/question-sheet/QuestionSheetOverlay';
import { InterviewPass } from '@/components/reservation/InterviewPass';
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
import {
  useCurrentMember,
  useMemberReservations,
} from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import { candidates } from '@/mocks/question-sheet/candidates';
import { myAvatar } from '@/mocks/waiting-room/participants';
import * as bookingStyles from '@/pages/reservation/ReservationLayout.css';
import { useAuthStore } from '@/stores/authStore';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import { visuallyHidden } from '@/styles/a11y.css';
import {
  canPrepareQuestions,
  formatRoomTime,
  preparationLeadTime,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { secondsBetween } from '@/utils/time';
import { BookedInterviewCard } from './components/BookedInterviewCard';
import { EmptyInterviewCard } from './components/EmptyInterviewCard';
import { KioskPrompt } from './components/KioskPrompt';
import { LobbyBooking } from './components/LobbyBooking';
import { type LobbyInteractable, LobbyScene } from './components/LobbyScene';
import { LobbyTutorial } from './components/LobbyTutorial';
import { MemberInterviewFloat } from './components/MemberInterviewFloat';
import { NoticeCard } from './components/NoticeCard';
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
  const { now, upcoming, notices } = useReservationSchedule();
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
  const tickets = useReservationStore((state) => state.tickets);
  const rooms = useReservationStore((state) => state.rooms);
  const reservations = useReservationStore((state) => state.reservations);
  const room = rooms.find(
    (item) => item.id === location.state?.confirmedRoomId,
  );
  const booking =
    offlineAuth && reservations.find((item) => item.roomId === room?.id);
  const next = upcoming[0];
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
  // 3D 씬이 키오스크 위 화면 좌표를 알려주면, 키오스크 사용 안내를 그 위에 띄운다.
  const [kioskAnchor] = useState(createScreenAnchor);
  const notice =
    offlineAuth && notices.find((item) => !readNoticeIds.includes(item.id));
  const bookingOpen = location.pathname === reservationPaths.booking;
  const [completedTourEmail, setCompletedTourEmail] = useState<string | null>(
    null,
  );
  // 튜토리얼 완료·건너뛰기에서는 안내를 열고, 일반 로비 입장은 계정별 최초 한 번만 안내한다.
  const showTour =
    !!email &&
    location.pathname === interviewPaths.lobbyHome &&
    !booking &&
    !sheet &&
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
      ? navigate(reservationPaths.booking)
      : navigate(reservationPaths.rooms);
  // 출입증·질문지·튜토리얼이 떠 있는 동안에는 로비 이동과 상호작용을 막는다.
  const isLobbyFocused =
    !showTour &&
    !booking &&
    !sheet &&
    !bookingOpen &&
    location.pathname !== interviewPaths.tutorial;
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
            role={
              offlineAuth
                ? (next?.role ?? 'interviewee')
                : nextBooking?.role === 'INTERVIEWER'
                  ? 'interviewer'
                  : 'interviewee'
            }
            avatar={
              offlineAuth ? myAvatar : member?.avatarId === 2 ? 'girl' : 'boy'
            }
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
                notice.action === '질문지 작성' || Boolean(notice.reminderTime)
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
      </SpaceShell>
      {showTour && <LobbyTutorial close={finishLobbyTutorial} />}
      {bookingOpen && email && <LobbyBooking close={returnToLobby} />}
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
