import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/common/Button';
import { interviewPaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import type { emptyRoom } from '@/hooks/waiting-room/roomSnapshot';
import { InterviewRoomScene } from '@/pages/interview-room/components/InterviewRoomScene';
import type { Participant } from '@/types/waiting-room/participant';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { InterviewerWaitingRoomScene } from './InterviewerWaitingRoomScene';
import * as styles from './LiveInterview.css';
import { LiveIntervieweeRoom } from './LiveIntervieweeRoom';
import { MemberWrittenQuestions } from './MemberWrittenQuestions';
import type { RoomVoiceState } from './RoomVoice';
import { WaitingRoomScene } from './WaitingRoomScene';

const stages: Record<string, string> = {
  WAITING: '대기 중',
  SEATING: '착석',
  INTERVIEWING: '면접 진행 중',
  FINISHED: '면접 종료',
};
export function LiveInterview({
  room,
  channel,
  roomId,
  voice,
  isIntervieweeRoom,
}: {
  room: typeof emptyRoom;
  channel: WebSocket;
  roomId: string;
  voice: RoomVoiceState;
  /** 면접자의 착석·면접·종료 단계. 3D 면접장 위에 HUD를 올린 면접방 화면으로 보여준다. */
  isIntervieweeRoom: boolean;
}) {
  const [target, setTarget] = useState('');
  const [text, setText] = useState('');
  const [anchor] = useState(createScreenAnchor);
  const now = useNow();
  const self = room.participants.find((p) => p.participantId === room.selfId);
  const interview = room.interview;
  if (!self || !interview) return null;
  const stage = interview.stage;
  const active = stage === 'INTERVIEWING';
  const candidates = room.participants.filter(
    (p) => p.role === 'INTERVIEWEE' && p.state === 'CONNECTED',
  );
  const recipient =
    candidates.find((p) => p.participantId === target) ?? candidates[0];
  const question = interview.currentQuestion;
  const participants = room.participants.map(
    (p): Participant => ({
      id: p.participantId,
      nickname: p.nickname,
      role: p.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee',
      avatar: p.avatar === '2' || p.avatar === 'girl' ? 'girl' : 'boy',
      isMe: p.participantId === room.selfId,
      isReady: p.ready,
    }),
  );
  const waitingParticipants = participants.filter(
    (p) =>
      p.role === (self.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee'),
  );
  const isSeated =
    active ||
    self.role === 'INTERVIEWER' ||
    interview.seatedParticipantIds.includes(self.participantId);
  function send(type: string, payload?: object) {
    if (channel.readyState === WebSocket.OPEN)
      channel.send(JSON.stringify({ type, payload }));
  }
  if (isIntervieweeRoom)
    return (
      <LiveIntervieweeRoom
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
  return (
    <section>
      <h2>{stages[stage] ?? '면접 진행 중'}</h2>
      {interview.endsAt !== null && (
        <p>
          남은 시간 {Math.max(0, Math.ceil((interview.endsAt - now) / 1000))}초
        </p>
      )}
      <ul>
        {room.participants.map((p) => (
          <li key={p.participantId}>
            {p.nickname} · {p.role === 'INTERVIEWER' ? '면접관' : '면접자'} ·{' '}
            {p.state === 'RECONNECTING'
              ? '재접속 중'
              : p.ready
                ? '준비 완료'
                : '대기 중'}
            {interview.seatedParticipantIds.includes(p.participantId) &&
              ' · 착석'}
          </li>
        ))}
      </ul>
      {stage === 'WAITING' && (
        <>
          <div style={{ height: '40vh' }}>
            {self.role === 'INTERVIEWER' ? (
              <InterviewerWaitingRoomScene
                participants={waitingParticipants}
                canMove
                positions={room.positions}
                onMove={(move) => send('space.move', move)}
              />
            ) : (
              <WaitingRoomScene
                participants={waitingParticipants}
                canMove
                onNearbyChange={() => {}}
                npcAnchor={anchor}
                positions={room.positions}
                onMove={(move) => send('space.move', move)}
              />
            )}
          </div>
          {isDemoRoom(roomId) && self.role === 'INTERVIEWER' && (
            <Button
              onClick={() =>
                send('interview.advanceStage', { expectedStage: stage })
              }
            >
              면접 시작하기
            </Button>
          )}
          <Button onClick={() => send('room.setReady', { ready: !self.ready })}>
            {self.ready ? '준비 취소' : '준비 완료'}
          </Button>
          {self.role === 'INTERVIEWER' && (
            <MemberWrittenQuestions
              roomId={roomId}
              remainingSeconds={
                interview.endsAt === null
                  ? undefined
                  : Math.max(0, Math.ceil((interview.endsAt - now) / 1000))
              }
            />
          )}
        </>
      )}
      {(stage === 'SEATING' || active) && (
        <section aria-label='3D 면접장' className={styles.room}>
          <div className={styles.scene}>
            <InterviewRoomScene
              participants={participants}
              isSeated={isSeated}
              onNearbyChange={() => {}}
              seatAnchor={anchor}
            />
          </div>
          {active && question && (
            <p className={styles.question} aria-live='polite'>
              {
                room.participants.find(
                  (p) => p.participantId === question.targetParticipantId,
                )?.nickname
              }{' '}
              · {question.text}
            </p>
          )}
        </section>
      )}
      {stage === 'SEATING' && !isSeated && (
        <Button onClick={() => send('interview.sit')}>착석하기</Button>
      )}
      {active && self.role === 'INTERVIEWER' && (
        <>
          <label>
            면접자
            <select
              value={recipient?.participantId ?? ''}
              onChange={(e) => setTarget(e.target.value)}
            >
              {candidates.map((p) => (
                <option key={p.participantId} value={p.participantId}>
                  {p.nickname}
                </option>
              ))}
            </select>
          </label>
          <label>
            질문
            <input
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <Button
            disabled={!recipient || !text.trim()}
            onClick={() => {
              if (recipient)
                send('interview.askQuestion', {
                  targetParticipantId: recipient.participantId,
                  text: text.trim(),
                });
            }}
          >
            질문 보내기
          </Button>
          <Button
            onClick={() =>
              send('interview.advanceStage', { expectedStage: stage })
            }
          >
            면접 종료하기
          </Button>
        </>
      )}
      {stage === 'FINISHED' &&
        !isDemoRoom(roomId) &&
        self.role === 'INTERVIEWER' && (
          <Link to={`${interviewPaths.writeReview}?roomId=${roomId}`}>
            평가 작성하기
          </Link>
        )}
      {room.notice && <p role='alert'>{room.notice}</p>}
    </section>
  );
}
