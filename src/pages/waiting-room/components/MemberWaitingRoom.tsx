import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useEffect, useState } from 'react';
import {
  Navigate,
  useBeforeUnload,
  useBlocker,
  useNavigate,
} from 'react-router';
import { Button } from '@/components/common/Button';
import { Glyph } from '@/components/common/Glyph';
import { iconButton } from '@/components/common/IconButton.css';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import {
  rememberFinishedInterview,
  useMemberRoomBooking,
} from '@/hooks/reservation/useMemberReservations';
import { useRoomConnection } from '@/hooks/waiting-room/useRoomConnection';
import { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import { isOnDemand } from '@/utils/memberBooking';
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
  if (!/^[1-9]\d*$/.test(roomId))
    return <Navigate to={myPagePaths.schedule} replace />;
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
  const { booking, capacity, isLoading } = useMemberRoomBooking(roomId);
  const free = !!booking && isOnDemand(booking.room);
  const { state, room, channel } = useRoomConnection(roomId, free);
  const stage = room.interview?.stage;
  const running = stage === 'SEATING' || stage === 'INTERVIEWING';
  const [isMicChecked, setIsMicChecked] = useState(false);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [hasAutoJoinedVoice, setHasAutoJoinedVoice] = useState(false);
  // 자유방은 진행 중에도 출석할 수 있다. 대기실이 닫혀도 완료 신호를 보내고 재접속 시 재전송한다.
  const attendanceChannel =
    stage === 'WAITING' || (free && running) ? channel : null;
  useEffect(() => {
    if (isMicChecked && attendanceChannel?.readyState === WebSocket.OPEN)
      attendanceChannel.send(JSON.stringify({ type: 'room.completeMicCheck' }));
  }, [attendanceChannel, isMicChecked]);
  useEffect(() => {
    if (stage === 'FINISHED' && booking) rememberFinishedInterview(booking);
  }, [stage, booking]);

  const self = room.participants.find((p) => p.participantId === room.selfId);
  // 서버 계약상 FINISHED/CANCELED에 도달하면 음성 연결을 즉시 정리한다.
  // 대기 중 면접관은 서버의 역할별 음성 그룹을 사용하고 면접자는 로컬 마이크만 사용한다.
  const voiceChannel =
    running || (stage === 'WAITING' && self?.role === 'INTERVIEWER')
      ? channel
      : null;
  // 면접자 면접방 HUD의 마이크 버튼도 같은 음성을 쓰도록 여기서 한 번만 연결한다.
  const voice = useRoomVoice(voiceChannel);
  const inInterview = running || stage === 'FINISHED';
  const hasHud = inInterview && !!self;
  const isInterviewee = self?.role === 'INTERVIEWEE';
  const hasSheet =
    self?.role === 'INTERVIEWER' && stage === 'INTERVIEWING' && !!channel;
  const isFinished = stage === 'FINISHED';
  const isReconnecting = state === 'reconnecting';
  const active =
    (state === 'joined' || isReconnecting) && (running || stage === 'WAITING');
  useBlocker(({ historyAction }) => active && historyAction === 'POP');
  useBeforeUnload((event) => {
    if (!active) return;
    event.preventDefault();
    event.returnValue = true;
  });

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
  const needsMicCheck =
    running && free && booking?.status === 'RESERVED' && !isMicChecked;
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
    state !== 'joined' &&
    !isReconnecting &&
    state !== 'connecting'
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
    (!self && (stage === 'WAITING' || needsMicCheck)) ||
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
  if (self && (stage === 'WAITING' || needsMicCheck)) {
    return (
      <LiveWaitingRoom
        roomId={roomId}
        booking={booking}
        capacity={capacity}
        room={room}
        self={self}
        channel={channel}
        isMicChecked={isMicChecked}
        onMicChecked={() => setIsMicChecked(true)}
        isReconnecting={isReconnecting}
        voice={voice}
      />
    );
  }
  return (
    <main className={styles.room({ finished: isFinished })}>
      <h1 className={visuallyHidden}>면접방</h1>
      {state !== 'joined' && (
        <p role='status' className={styles.status}>
          {messages[state]}
        </p>
      )}
      <RoomVoice
        aboveSheet={hasSheet}
        voice={voice}
        channel={voiceChannel}
        participants={room.participants}
        variant={hasHud ? 'hud' : 'controls'}
      />
      {channel && (
        <LiveInterview
          room={room}
          channel={channel}
          roomId={roomId}
          capacity={capacity}
          free={free}
          voice={voice}
        />
      )}
      {state === 'unavailable' && (
        <Button className={styles.retry} onClick={retry}>
          다시 연결
        </Button>
      )}
      {/* 면접이 끝나면 면접자는 종료 카드의 로비로 돌아가기로 나간다. */}
      {!isFinished && isInterviewee && (
        <>
          <button
            type='button'
            aria-label='면접 나가기'
            className={[
              iconButton({ variant: 'filled', size: 'large' }),
              styles.exit,
            ].join(' ')}
            onClick={() => setIsLeaveDialogOpen(true)}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </button>
          {/* 화면을 떠나면 연결을 닫으며 서버에 room.leave를 보낸다. */}
          <IntervieweeLeaveDialog
            isOpen={isLeaveDialogOpen}
            isOnDemandRoom={free}
            onContinue={() => setIsLeaveDialogOpen(false)}
            onLeave={() =>
              navigate(interviewPaths.lobbyHome, { replace: true })
            }
          />
        </>
      )}
    </main>
  );
}
