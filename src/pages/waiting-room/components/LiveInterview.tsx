import {
  type emptyRoom,
  getRoomAvatar,
} from '@/hooks/waiting-room/roomSnapshot';
import type { Participant } from '@/types/waiting-room/participant';
import { LiveInterviewRoom } from './LiveInterviewRoom';
import type { RoomVoiceState } from './RoomVoice';

const stages: Record<string, string> = {
  SEATING: '착석',
  INTERVIEWING: '면접 진행 중',
  FINISHED: '면접 종료',
};
export function LiveInterview({
  room,
  channel,
  confirmingExit,
  onRequestExit,
  onCancelExit,
  roomId,
  capacity,
  free,
  voice,
}: {
  room: typeof emptyRoom;
  channel: WebSocket | null;
  confirmingExit: boolean;
  onRequestExit: () => void;
  onCancelExit: () => void;
  roomId: string;
  capacity: number | undefined;
  free: boolean;
  voice: RoomVoiceState;
}) {
  const self = room.participants.find((p) => p.participantId === room.selfId);
  const interview = room.interview;
  if (!self || !interview) return null;
  const stage = interview.stage;
  const active = stage === 'INTERVIEWING';
  const participants = room.participants.map(
    (p): Participant => ({
      id: p.participantId,
      nickname: p.nickname,
      role: p.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee',
      avatar: getRoomAvatar(p),
      isMe: p.participantId === room.selfId,
      // 면접방에서는 준비 상태를 보여주지 않는다.
      isReady: true,
    }),
  );
  const isSeated =
    active ||
    self.role === 'INTERVIEWER' ||
    interview.seatedParticipantIds.includes(self.participantId);
  function send(type: string, payload?: object) {
    if (channel?.readyState !== WebSocket.OPEN) return false;
    channel.send(JSON.stringify({ type, payload }));
    return true;
  }
  return (
    <LiveInterviewRoom
      connected={channel !== null}
      confirmingExit={confirmingExit}
      onRequestExit={onRequestExit}
      onCancelExit={onCancelExit}
      roomId={roomId}
      capacity={capacity}
      free={free}
      onQuestion={(targetParticipantId, text) =>
        send('interview.askQuestion', { targetParticipantId, text })
      }
      onFinish={() => send('interview.advanceStage', { expectedStage: stage })}
      heading={stages[stage] ?? '면접 진행 중'}
      interview={interview}
      interviewErrorCount={room.interviewErrorCount}
      self={self}
      members={room.participants}
      participants={participants}
      isSeated={isSeated}
      notice={room.notice}
      voice={voice}
      onSit={() => send('interview.sit')}
    />
  );
}
