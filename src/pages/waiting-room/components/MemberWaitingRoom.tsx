import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { reservationPaths } from '@/constants/common/paths';
import { useRoomConnection } from '@/hooks/waiting-room/useRoomConnection';
import { useAuthStore } from '@/stores/authStore';

import { LiveInterview } from './LiveInterview';

import { RoomVoice } from './RoomVoice';

const messages = {
  connecting: '대기실에 연결하고 있어요.',
  joined: '대기실에 입장했어요.',
  reconnecting: '대기실에 다시 연결하고 있어요.',
  unavailable: '대기실에 연결할 수 없어요.',
  forbidden: '이 면접방에 입장할 권한이 없어요.',
  replaced: '다른 탭에서 이 면접방에 접속했어요.',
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
  const { state, room, channel } = useRoomConnection(roomId);
  // 대기실에서는 아무도 서로의 목소리를 듣지 않도록, 면접 단계를 알고 대기 중이 아닐 때만 음성을 연다.
  // 서버 음성은 같은 방 전원에게 전달되므로 대기 중에는 음성에 참여하지 않는 것으로 나눈다.
  const stage = room.interview?.stage;
  const voiceChannel = stage && stage !== 'WAITING' ? channel : null;
  const inInterview =
    stage === 'SEATING' || stage === 'INTERVIEWING' || stage === 'FINISHED';
  if (state === 'login') return <Navigate to='/login' replace />;
  return (
    <main>
      <h1>{inInterview ? '면접방' : '면접 대기실'}</h1>
      {(!inInterview || state !== 'joined') && (
        <p role='status'>{messages[state]}</p>
      )}
      {channel && stage === 'WAITING' && (
        <p>
          대기실에서는 서로의 목소리가 들리지 않아요. 면접이 시작되면 음성에
          참여할 수 있어요.
        </p>
      )}
      <RoomVoice channel={voiceChannel} participants={room.participants} />
      {channel && (
        <LiveInterview room={room} channel={channel} roomId={roomId} />
      )}
      {state === 'unavailable' && <Button onClick={retry}>다시 연결</Button>}
      <Link to={reservationPaths.mine}>내 예약으로 나가기</Link>
    </main>
  );
}
