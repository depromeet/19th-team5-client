import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { iconButton } from '@/components/common/IconButton.css';
import { reservationPaths } from '@/constants/common/paths';
import type { InterviewCancelReason } from '@/hooks/waiting-room/roomSnapshot';
import { useRoomConnection } from '@/hooks/waiting-room/useRoomConnection';
import { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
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

const cancelMessages: Record<InterviewCancelReason, string> = {
  INSUFFICIENT_PARTICIPANTS: '참여 인원이 부족해 면접을 진행할 수 없어요.',
  ROLE_EMPTY: '참가자 이탈로 면접을 더 진행할 수 없어요.',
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
  const { state, room, channel } = useRoomConnection(roomId);
  const stage = room.interview?.stage;
  // 서버 계약상 FINISHED/CANCELED에 도달하면 음성 연결을 즉시 정리한다.
  // 면접자 대기실에서는 로컬 마이크만 사용한다. 면접관 대기 음성은 별도 이슈다.
  const voiceChannel =
    stage === 'SEATING' || stage === 'INTERVIEWING' ? channel : null;
  // 면접자 면접방 HUD의 마이크 버튼도 같은 음성을 쓰도록 여기서 한 번만 연결한다.
  const voice = useRoomVoice(voiceChannel);
  const inInterview =
    stage === 'SEATING' || stage === 'INTERVIEWING' || stage === 'FINISHED';
  const self = room.participants.find((p) => p.participantId === room.selfId);
  const hasHud = inInterview && !!self;
  const hasSheet =
    self?.role === 'INTERVIEWER' && stage === 'INTERVIEWING' && !!channel;
  const isFinished = stage === 'FINISHED';
  if (state === 'login') return <Navigate to='/login' replace />;
  if (stage === 'CANCELED') {
    const reason = room.interview?.cancelReason;
    return (
      <WaitingRoomEntryState
        title='면접이 취소되었어요'
        message={
          reason
            ? cancelMessages[reason]
            : '면접을 진행할 수 없어요. 내 예약에서 상태를 확인해 주세요.'
        }
      />
    );
  }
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
      {!isFinished && !hasSheet && (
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
