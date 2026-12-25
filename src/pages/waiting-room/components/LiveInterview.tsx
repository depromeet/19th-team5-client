import { useMemberRoomBooking } from '@/hooks/reservation/useMemberReservations';
import type { emptyRoom } from '@/hooks/waiting-room/roomSnapshot';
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
  roomId,
  voice,
}: {
  room: typeof emptyRoom;
  channel: WebSocket;
  roomId: string;
  voice: RoomVoiceState;
}) {
  const { capacity } = useMemberRoomBooking(roomId);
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
      avatar: p.avatar === '2' || p.avatar === 'girl' ? 'girl' : 'boy',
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
    if (channel.readyState === WebSocket.OPEN)
      channel.send(JSON.stringify({ type, payload }));
  }
  return (
    <LiveInterviewRoom
      roomId={roomId}
      capacity={capacity}
      onQuestion={(targetParticipantId, text) =>
        send('interview.askQuestion', { targetParticipantId, text })
      }
      onFinish={() => send('interview.advanceStage', { expectedStage: stage })}
      heading={stages[stage] ?? '면접 진행 중'}
      interview={interview}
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
