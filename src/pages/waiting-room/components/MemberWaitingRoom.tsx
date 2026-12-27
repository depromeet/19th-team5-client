import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { iconButton } from '@/components/common/IconButton.css';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { useRoomConnection } from '@/hooks/waiting-room/useRoomConnection';
import { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import { useInterviewRoomScheduleType } from '../hooks/useInterviewRoomScheduleType';
import { InterviewCanceledDialog } from './InterviewCanceledDialog';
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
    return <Navigate to={reservationPaths.mine} replace />;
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
  const isOnDemandRoom = useInterviewRoomScheduleType(roomId) === 'ON_DEMAND';
  const { state, room, channel } = useRoomConnection(roomId, {
    isOnDemandRoom,
  });
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [hasAutoJoinedVoice, setHasAutoJoinedVoice] = useState(false);
  // 대기실에서는 아무도 서로의 목소리를 듣지 않도록, 면접 단계를 알고 대기 중이 아닐 때만 음성을 연다.
  // 서버 음성은 같은 방 전원에게 전달되므로 대기 중에는 음성에 참여하지 않는 것으로 나눈다.
  const stage = room.interview?.stage;
  const isCanceled = stage === 'CANCELED';
  // 취소된 면접은 서버가 음성을 닫으므로 다시 참여하지 않는다.
  const voiceChannel =
    stage && stage !== 'WAITING' && !isCanceled ? channel : null;
  // 면접자 면접방 HUD의 마이크 버튼도 같은 음성을 쓰도록 여기서 한 번만 연결한다.
  const voice = useRoomVoice(voiceChannel);
  const inInterview =
    stage === 'SEATING' || stage === 'INTERVIEWING' || stage === 'FINISHED';
  const self = room.participants.find((p) => p.participantId === room.selfId);
  const hasHud = inInterview && !!self;
  const isInterviewee = self?.role === 'INTERVIEWEE';
  // 면접자는 대기실에서 마이크를 확인했으므로, 착석 단계가 되면 마이크를 끈 채로 음성에 바로 참여한다.
  if (isInterviewee && voiceChannel && !voice.enabled && !hasAutoJoinedVoice) {
    setHasAutoJoinedVoice(true);
    voice.join({ muted: true });
  }
  const hasSheet =
    self?.role === 'INTERVIEWER' && stage === 'INTERVIEWING' && !!channel;
  const isFinished = stage === 'FINISHED';
  if (state === 'login') return <Navigate to='/login' replace />;
  // 면접이 취소되면 대기실·면접장 대신 취소 안내만 띄운다.
  if (isCanceled)
    return (
      <main className={styles.room({ finished: true })}>
        <h1 className={visuallyHidden}>면접 취소</h1>
        <InterviewCanceledDialog
          reason={room.interview?.cancelReason}
          isInterviewee={isInterviewee}
        />
      </main>
    );
  // 다시 연결하는 동안에도 대기실을 그대로 두어 마이크와 열어 둔 화면을 지킨다.
  const isReconnecting = state === 'reconnecting';
  if (stage === 'WAITING' && self && (channel || isReconnecting)) {
    return (
      <LiveWaitingRoom
        roomId={roomId}
        room={room}
        self={self}
        channel={channel}
        isReconnecting={isReconnecting}
      />
    );
  }
  if (!inInterview) {
    return (
      <WaitingRoomEntryState
        message={messages[state]}
        onRetry={state === 'unavailable' ? retry : undefined}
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
        variant={!hasHud ? 'controls' : isFinished ? 'audio' : 'hud'}
      />
      {channel && (
        <LiveInterview
          room={room}
          channel={channel}
          roomId={roomId}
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
            isOnDemandRoom={isOnDemandRoom}
            onContinue={() => setIsLeaveDialogOpen(false)}
            onLeave={() =>
              navigate(interviewPaths.lobbyHome, { replace: true })
            }
          />
        </>
      )}
      {!isFinished && !isInterviewee && !hasSheet && (
        <Link
          to={reservationPaths.mine}
          aria-label='내 예약으로 나가기'
          className={[
            iconButton({ variant: 'filled', size: 'large' }),
            styles.exit,
          ].join(' ')}
        >
          <IconBracketLeftArrowRightLine aria-hidden='true' />
        </Link>
      )}
    </main>
  );
}
