import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/common/Button';
import { CountDown } from '@/components/common/CountDown';
import { iconButton } from '@/components/common/IconButton.css';
import { reservationPaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import type {
  emptyRoom,
  RoomParticipant,
} from '@/hooks/waiting-room/roomSnapshot';
import { useRoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';
import { npc, npcQuestions } from '@/mocks/waiting-room/npc';
import { useRecordingConsentStore } from '@/stores/waiting-room/recordingConsentStore';
import type { Participant } from '@/types/waiting-room/participant';
import { seatsPerRole } from '@/utils/reservation';
import * as styles from '../WaitingRoomPage.css';
import { MemberResume } from './MemberResume';
import { MemberWrittenQuestions } from './MemberWrittenQuestions';
import { MicDock } from './MicDock';
import { MicPermissionDialog } from './MicPermissionDialog';
import { MicTestDialog } from './MicTestDialog';
import { NpcPracticeSheet } from './NpcPracticeSheet';
import { WaitingRoomSpace } from './WaitingRoomSpace';

type Panel = 'mic' | 'document' | 'practice' | null;

export function LiveWaitingRoom({
  roomId,
  room,
  self,
  channel,
}: {
  roomId: string;
  room: typeof emptyRoom;
  self: RoomParticipant;
  channel: WebSocket;
}) {
  const isInterviewer = self.role === 'INTERVIEWER';
  const role = isInterviewer ? 'interviewer' : 'interviewee';
  const booking = useMemberReservations().data?.find(
    (item) => item.room.id === Number(roomId) && item.status === 'RESERVED',
  );
  const scheduledStart =
    booking && !isDemoRoom(roomId)
      ? Date.parse(booking.room.startsAt)
      : undefined;
  const startsAt = room.interview?.endsAt ?? scheduledStart;
  const now = useNow(startsAt !== undefined);
  const seconds =
    startsAt !== undefined && Number.isFinite(startsAt)
      ? Math.max(0, Math.ceil((startsAt - now) / 1000))
      : undefined;
  const starting = seconds !== undefined && seconds > 0 && seconds <= 3;
  const [panel, setPanel] = useState<Panel>('mic');
  if (starting && panel !== null) setPanel(null);
  const participants = room.participants
    .filter((p) => p.role === self.role)
    .map(
      (p): Participant => ({
        id: p.participantId,
        nickname: p.nickname,
        role,
        avatar: p.avatar === '2' || p.avatar === 'girl' ? 'girl' : 'boy',
        isMe: p.participantId === room.selfId,
        // 서버가 준비 상태를 보내지 않는다. 내 마이크 체크 상태는 참가자 패널 단계에서 연결한다.
        isReady: false,
        isReconnecting: p.state === 'RECONNECTING',
      }),
    );
  function send(type: string, payload: object) {
    if (channel.readyState === WebSocket.OPEN)
      channel.send(JSON.stringify({ type, payload }));
  }
  return (
    <WaitingRoomSpace
      interviewRole={role}
      participants={participants}
      capacity={seatsPerRole}
      title={booking?.room.title ?? '면접 대기실'}
      remainingSeconds={seconds}
      positions={room.positions}
      onMove={(move) => send('space.move', move)}
      isRoomFocused={!starting && panel === null}
      openNpc={() => setPanel('practice')}
      countdown={
        starting ? (
          <div className={styles.startCountdown}>
            <CountDown seconds={seconds} />
          </div>
        ) : undefined
      }
    >
      <Link
        className={`${iconButton({ variant: 'filled', size: 'large' })} ${styles.memberExit}`}
        to={reservationPaths.mine}
        aria-label='내 예약으로 나가기'
      >
        <IconBracketLeftArrowRightLine />
      </Link>
      {!starting && (
        <>
          <div className={styles.memberDock}>
            <p className={styles.voiceHint}>
              대기실에서는 서로의 목소리가 들리지 않아요.
            </p>
            <MicDock
              isMicOn={false}
              label='마이크 테스트'
              onToggleMic={() => setPanel('mic')}
            />
          </div>
          {isDemoRoom(roomId) && isInterviewer && (
            <Button
              className={styles.demoStart}
              variant='dark'
              onClick={() =>
                send('interview.advanceStage', { expectedStage: 'WAITING' })
              }
            >
              면접 시작하기
            </Button>
          )}
          {isInterviewer ? (
            <MemberWrittenQuestions
              className={styles.documentPeek}
              roomId={roomId}
              remainingSeconds={seconds}
              isOpen={panel === 'document'}
              onOpen={() => setPanel('document')}
              onClose={() => setPanel(null)}
            />
          ) : (
            <MemberResume
              nickname={self.nickname}
              isOpen={panel === 'document'}
              remainingSeconds={seconds}
              onOpen={() => setPanel('document')}
              onClose={() => setPanel(null)}
            />
          )}
          {panel === 'mic' && (
            <LocalMicTest roomId={roomId} onClose={() => setPanel(null)} />
          )}
          {!isInterviewer && panel === 'practice' && (
            <NpcPracticeSheet
              isOpen
              npc={npc}
              questions={npcQuestions}
              onClose={() => setPanel(null)}
            />
          )}
        </>
      )}
      {room.notice && (
        <p className={styles.memberNotice} role='alert'>
          {room.notice}
        </p>
      )}
    </WaitingRoomSpace>
  );
}

/** 테스트 음성은 브라우저에서만 재생한다. 닫거나 서버 단계가 바뀌면 트랙과 녹음을 정리한다. */
function LocalMicTest({
  roomId,
  onClose,
}: {
  roomId: string;
  onClose: () => void;
}) {
  const [started, setStarted] = useState(false);
  const mic = useRoomMicrophone({ enabled: started, isTesting: true });
  const recordingSelected = useRecordingConsentStore(
    (state) => state.consents[roomId] ?? false,
  );
  const setConsent = useRecordingConsentStore((state) => state.setConsent);
  return mic.isPermissionDenied ? (
    <MicPermissionDialog
      isOpen
      isChecking={mic.status === 'requesting'}
      onRetry={mic.retry}
      retryLabel='다시 테스트 하기'
    />
  ) : (
    <MicTestDialog
      isOpen
      microphone={mic}
      onStart={started ? undefined : () => setStarted(true)}
      onComplete={onClose}
      recordingSelected={recordingSelected}
      onRecordingChange={(selected) => setConsent(roomId, selected)}
    />
  );
}
