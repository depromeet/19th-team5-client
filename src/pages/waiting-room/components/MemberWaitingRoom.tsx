import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Navigate,
  useBeforeUnload,
  useBlocker,
  useNavigate,
} from 'react-router';
import { Glyph } from '@/components/common/Glyph';
import { iconButton } from '@/components/common/IconButton.css';
import { FloatingError } from '@/components/common/ReadError';
import { interviewPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import {
  rememberFinishedInterview,
  useMemberRoomBooking,
} from '@/hooks/reservation/useMemberReservations';
import {
  rejoinGraceMs,
  useRoomConnection,
} from '@/hooks/waiting-room/useRoomConnection';
import { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import {
  allowLobbyExit,
  rememberRoomAccess,
} from '@/utils/interviewRoomMiddleware';
import {
  isLegacyDemo,
  isOnDemand,
  memberBookingState,
} from '@/utils/memberBooking';
import { ConnectionLostDialog } from './ConnectionLostDialog';
import { InterviewCanceled } from './InterviewCanceled';
import { IntervieweeLeaveDialog } from './IntervieweeLeaveDialog';
import { LiveInterview } from './LiveInterview';
import { LiveWaitingRoom } from './LiveWaitingRoom';
import * as styles from './MemberWaitingRoom.css';
import { RoomVoice } from './RoomVoice';
import { WaitingRoomEntryState } from './WaitingRoomEntryState';

const messages = {
  connecting: '대기실에 연결하고 있어요.',
  joined: '대기실에 입장했어요.',
  reconnecting: '대기실에 다시 연결하고 있어요.',
  unavailable: '대기실에 연결할 수 없어요.',
  forbidden: '이 면접방에 입장할 권한이 없어요.',
  replaced: '다른 탭에서 이 면접방에 접속했어요.',
  noShow: '입장 가능 시간이 지나 이 면접에 참여할 수 없어요.',
  closed: '대기실 입장이 종료되었거나 아직 열리지 않았어요.',
  login: '로그인이 필요해요.',
};

export function MemberWaitingRoom({ roomId }: { roomId: string }) {
  const [attempt, setAttempt] = useState(0);
  const email = useAuthStore((session) => session.email);
  if (!email) return <Navigate to='/login' replace />;
  return (
    <ConnectedRoom
      key={`${roomId}:${email}:${attempt}`}
      roomId={roomId}
      retry={() => setAttempt((value) => value + 1)}
    />
  );
}

function ConnectedRoom({
  roomId,
  retry,
}: {
  roomId: string;
  retry: () => void;
}) {
  const navigate = useNavigate();
  const { booking, capacity, isLoading, failures } =
    useMemberRoomBooking(roomId);
  const free = !!booking && isOnDemand(booking.room);
  const plannedStart = booking
    ? memberBookingState(booking, Date.now()).interviewStart
    : undefined;
  const {
    state,
    room,
    channel,
    disconnectedAt,
    signaling,
    restartVoice,
    rejoinDeadline,
    retryNow,
    leave,
  } = useRoomConnection(roomId, free, plannedStart);
  const stage = room.interview?.stage;
  const running = stage === 'SEATING' || stage === 'INTERVIEWING';
  const [isMicChecked, setIsMicChecked] = useState(false);
  const [exitRequested, setExitRequested] = useState(false);
  const leaving = useRef(false);
  const micChecked = isMicChecked || (!free && booking?.status === 'ATTENDED');
  const [hasAutoJoinedVoice, setHasAutoJoinedVoice] = useState(false);
  // 자유방은 진행 중에도 출석할 수 있다. 대기실이 닫혀도 완료 신호를 보내고 재접속 시 재전송한다.
  const attendanceChannel =
    stage === 'WAITING' || (free && running) ? channel : null;
  useEffect(() => {
    if (micChecked && attendanceChannel?.readyState === WebSocket.OPEN)
      attendanceChannel.send(JSON.stringify({ type: 'room.completeMicCheck' }));
  }, [attendanceChannel, micChecked]);
  useLayoutEffect(() => {
    if (!booking) return;
    if (stage === 'FINISHED') rememberFinishedInterview(booking);
    if (
      stage === 'CANCELED' ||
      stage === 'FINISHED' ||
      ['noShow', 'closed', 'replaced', 'forbidden', 'login'].includes(state)
    )
      rememberRoomAccess(booking, false);
    else if (state === 'joined') rememberRoomAccess(booking, true);
  }, [stage, booking, state]);

  const self = room.participants.find((p) => p.participantId === room.selfId);
  const isFinished = stage === 'FINISHED';
  const isWaiting = stage === 'WAITING';
  const isInterviewee = self?.role === 'INTERVIEWEE';
  const needsMicCheck =
    running && free && booking?.status === 'RESERVED' && !micChecked;
  const canFinish = self?.role === 'INTERVIEWER' && running && !needsMicCheck;
  const hasSheet = canFinish && stage === 'INTERVIEWING';
  const isConnectionLost =
    disconnectedAt !== null &&
    (state === 'reconnecting' || state === 'unavailable');
  const active =
    !!room.selfId &&
    (!isWaiting || !!self) &&
    (isWaiting || running) &&
    (state === 'joined' || isConnectionLost);
  const now = useNow(isConnectionLost);
  const voiceAllowed = running || (isWaiting && self?.role === 'INTERVIEWER');
  const voiceChannel = voiceAllowed ? channel : null;
  // 중복 접속, 종료, 재시작 또는 5분 자원 유예 만료 시 기존 음성을 해제한다.
  const keepVoice =
    active &&
    voiceAllowed &&
    !restartVoice &&
    (disconnectedAt === null || now < disconnectedAt + rejoinGraceMs);
  const voice = useRoomVoice(
    signaling,
    keepVoice ? room.selfId : null,
    !!voiceChannel,
  );
  const unrestricted = free || (!!booking && isLegacyDemo(booking.room));
  const seating = room.interview?.endsAt ?? plannedStart;
  const waitingGrace = isWaiting && (seating === undefined || now < seating);
  const remaining =
    unrestricted || waitingGrace || rejoinDeadline === null
      ? null
      : Math.max(
          0,
          Math.ceil(
            (rejoinDeadline - Math.max(now, disconnectedAt ?? now)) / 1000,
          ),
        );
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active &&
      !leaving.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useBeforeUnload((event) => {
    if (!active || leaving.current) return;
    event.preventDefault();
    event.returnValue = true;
  });

  // 연결이 끊기면 이전 나가기 요청은 폐기하고 D-14만 표시한다.
  useEffect(() => {
    if (!isConnectionLost) return;
    setExitRequested(false);
    if (blocker.state === 'blocked') blocker.reset();
  }, [isConnectionLost, blocker]);

  function cancelExit() {
    setExitRequested(false);
    if (blocker.state === 'blocked') blocker.reset();
  }
  function confirmExit() {
    if (leaving.current) return;
    leaving.current = true;
    cancelExit();
    leave();
    allowLobbyExit();
    void navigate(interviewPaths.lobbyHome, { replace: true });
  }
  const confirmOpen =
    !isConnectionLost && (exitRequested || blocker.state === 'blocked');
  const bookingError =
    failures.length && !isFinished ? (
      <div className={styles.bookingError}>
        <FloatingError queries={failures} title='예약을 확인하지 못했어요.' />
      </div>
    ) : null;
  const dialog =
    active &&
    (isConnectionLost ? (
      <ConnectionLostDialog
        remaining={remaining}
        waiting={waitingGrace && micChecked && !unrestricted}
        onLeave={confirmExit}
        onRetry={retryNow}
      />
    ) : (
      confirmOpen &&
      !canFinish && (
        <IntervieweeLeaveDialog
          isOpen
          isOnDemandRoom={unrestricted}
          onContinue={cancelExit}
          onLeave={confirmExit}
        />
      )
    ));
  if (state === 'login') return <Navigate to='/login' replace />;
  if (stage === 'CANCELED') {
    return (
      <InterviewCanceled
        roomId={roomId}
        reason={room.interview?.cancelReason}
        role={self?.role}
      />
    );
  }
  // 면접자는 대기실에서 마이크를 확인했으므로, 면접실 화면이 열리면 마이크를 끈 채로 음성에 바로 참여한다.
  // 자유방에서 아직 마이크 체크 중이면(needsMicCheck) 녹음과 마이크가 겹치지 않도록 마친 뒤에 참여한다.
  if (
    isInterviewee &&
    voiceChannel &&
    !isLoading &&
    !needsMicCheck &&
    !voice.enabled &&
    !hasAutoJoinedVoice
  ) {
    setHasAutoJoinedVoice(true);
    voice.join({ muted: true });
  }
  if (
    !isFinished &&
    !isConnectionLost &&
    state !== 'joined' &&
    state !== 'connecting' &&
    state !== 'reconnecting'
  ) {
    return (
      <WaitingRoomEntryState
        message={messages[state]}
        onRetry={state === 'unavailable' ? retry : undefined}
      />
    );
  }
  if (
    !stage ||
    (!self && (isWaiting || needsMicCheck)) ||
    (!isFinished && isLoading)
  ) {
    return (
      <main className={styles.pending} aria-busy='true'>
        <Glyph name='microphone' color='gradient' width={64} height={64} />
        <p role='status' className={visuallyHidden}>
          {state === 'joined' ? messages.joined : '연결 중'}
        </p>
      </main>
    );
  }
  // 다시 연결하는 동안에도 대기실을 그대로 두어 마이크와 열어 둔 화면을 지킨다.
  if ((isWaiting || needsMicCheck) && self) {
    return (
      <>
        <LiveWaitingRoom
          roomId={roomId}
          booking={booking}
          capacity={capacity}
          room={room}
          self={self}
          channel={channel}
          isMicChecked={micChecked}
          onMicChecked={() => setIsMicChecked(true)}
          isReconnecting={isConnectionLost}
          confirmingExit={confirmOpen}
          onExit={() => setExitRequested(true)}
          voice={voice}
        />
        {bookingError}
        {dialog}
      </>
    );
  }
  return (
    <main className={styles.room({ finished: isFinished })}>
      <h1 className={visuallyHidden}>면접방</h1>
      <RoomVoice
        aboveSheet={hasSheet}
        voice={voice}
        channel={voiceChannel}
        participants={room.participants}
        variant={self ? 'hud' : 'controls'}
      />
      {self && (
        <LiveInterview
          confirmingExit={confirmOpen}
          onRequestExit={() => setExitRequested(true)}
          onCancelExit={cancelExit}
          room={room}
          channel={channel}
          roomId={roomId}
          capacity={capacity}
          free={free}
          voice={voice}
        />
      )}
      {/* 면접이 끝나면 면접자는 종료 카드의 로비로 돌아가기로 나간다. */}
      {self && !isFinished && !hasSheet && (
        <button
          type='button'
          aria-label='면접 나가기'
          className={[
            iconButton({ variant: 'filled', size: 'large' }),
            styles.exit,
          ].join(' ')}
          onClick={() => setExitRequested(true)}
        >
          <IconBracketLeftArrowRightLine aria-hidden='true' />
        </button>
      )}
      {bookingError}
      {dialog}
    </main>
  );
}
