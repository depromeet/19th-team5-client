import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { Button } from '@/components/common/Button';
import { CountDown } from '@/components/common/CountDown';
import { iconButton } from '@/components/common/IconButton.css';
import { MicButton } from '@/components/common/MicButton';
import { interviewPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import {
  type emptyRoom,
  getRoomAvatar,
  type RoomParticipant,
} from '@/hooks/waiting-room/roomSnapshot';
import { rejoinGraceSeconds } from '@/hooks/waiting-room/useRoomConnection';
import {
  type RoomMicrophone,
  useRoomMicrophone,
} from '@/hooks/waiting-room/useRoomMicrophone';
import { npc, npcQuestions } from '@/mocks/waiting-room/npc';
import { useRecordingConsentStore } from '@/stores/waiting-room/recordingConsentStore';
import type { Participant } from '@/types/waiting-room/participant';
import { allowLobbyExit } from '@/utils/interviewRoomMiddleware';
import { isLegacyDemo, isOnDemand, roomTimestamp } from '@/utils/memberBooking';
import { memberWaitingRoomDuration } from '@/utils/reservation';
import * as styles from '../WaitingRoomPage.css';
import { ConnectionLostDialog } from './ConnectionLostDialog';
import { MemberResume } from './MemberResume';
import { MemberWrittenQuestions } from './MemberWrittenQuestions';
import { MicDock } from './MicDock';
import { MicPermissionDialog } from './MicPermissionDialog';
import { MicTestDialog } from './MicTestDialog';
import { NpcPracticeSheet } from './NpcPracticeSheet';
import { RoomVoice, type RoomVoiceState } from './RoomVoice';
import { WaitingRoomSpace } from './WaitingRoomSpace';

type Panel = 'mic' | 'document' | 'practice' | 'editor' | null;

export function LiveWaitingRoom({
  roomId,
  booking,
  capacity,
  room,
  self,
  channel,
  isMicChecked,
  onMicChecked,
  isReconnecting,
  confirmingExit,
  onExit,
  voice,
}: {
  roomId: string;
  booking?: MemberReservation;
  capacity: number | undefined;
  room: typeof emptyRoom;
  self: RoomParticipant;
  channel: WebSocket | null;
  isMicChecked: boolean;
  onMicChecked: () => void;
  isReconnecting: boolean;
  confirmingExit: boolean;
  onExit: () => void;
  voice: RoomVoiceState;
}) {
  const isInterviewer = self.role === 'INTERVIEWER';
  const role = isInterviewer ? 'interviewer' : 'interviewee';
  // RSV-05: startsAt은 대기실 오픈 시각이며, 면접 시작은 20분 뒤다.
  // 시연방 WAITING에는 종료 시각이 없으므로 예약 시각으로 대체하지 않는다.
  const schedule = booking?.room;
  const free = !!schedule && isOnDemand(schedule);
  const startTime = roomTimestamp(schedule?.startsAt);
  const demo = isLegacyDemo({
    id: Number(roomId),
    scheduleType: schedule?.scheduleType,
  });
  const scheduledStart =
    schedule && !free && !demo && startTime !== undefined
      ? startTime + memberWaitingRoomDuration
      : undefined;
  const startsAt =
    room.interview?.stage === 'WAITING'
      ? (room.interview.endsAt ?? scheduledStart)
      : undefined;
  const now = useNow(startsAt !== undefined);
  const seconds =
    startsAt !== undefined && Number.isFinite(startsAt)
      ? Math.max(0, Math.ceil((startsAt - now) / 1000))
      : undefined;
  // 0초가 되어도 서버의 SEATING 신호 전까지 대기실을 다시 열지 않는다.
  const starting = seconds !== undefined && seconds <= 3;
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>(isMicChecked ? null : 'mic');
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(80);
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const measure = () =>
      setHeaderHeight(Math.ceil(header.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  // 확인을 누르면 이번 끊김 동안에는 끊김 안내를 다시 띄우지 않는다.
  const [isLostNoticeClosed, setIsLostNoticeClosed] = useState(false);
  if (!isReconnecting && isLostNoticeClosed) setIsLostNoticeClosed(false);
  // 편집기는 카운트다운에 가려져도 서버 착석 전까지 마지막 저장을 마칠 수 있게 유지한다.
  if (starting && panel !== null && panel !== 'editor') setPanel(null);
  if (isReconnecting && panel === 'practice') setPanel(null);
  // 마이크는 입장하자마자 켜서 테스트를 바로 시작하고, 대기실에 있는 동안 유지한다. 테스트 중에만 소리를 받고
  // 테스트를 마치면 꺼진(음소거) 채로 들어와 하단 독에서 켜고 끈다.
  // 마이크 확인을 마쳤는지는 나만 안다. 서버가 다른 참가자의 상태를 보내지 않아 배지는 내 것만 띄운다.
  const mic = useRoomMicrophone({
    isTesting: panel === 'mic',
    enabled: !isInterviewer || !isMicChecked,
  });
  const joinMuted = useEffectEvent(() => voice.joinMuted());
  useEffect(() => {
    if (isInterviewer && isMicChecked && channel && !voice.enabled) joinMuted();
  }, [isInterviewer, isMicChecked, channel, voice.enabled]);
  const roomMic = isInterviewer && isMicChecked;
  const micOn = roomMic
    ? !!voice.microphone && !voice.muted
    : mic.status === 'live' && !mic.isMuted;
  const micStream = roomMic ? voice.microphone : mic.stream;
  const toggleMic = roomMic
    ? voice.state === 'failed' || voice.state === 'denied' || !voice.enabled
      ? voice.joinMuted
      : voice.toggleMute
    : mic.status === 'live'
      ? mic.toggleMute
      : mic.retry;
  // 패널에는 면접자와 면접관을 모두 나를 맨 앞, 면접자, 면접관 순으로 보여 주고, 3D 장면에는 같은 역할만 둔다.
  const roster = room.participants
    .map(
      (p): Participant => ({
        id: p.participantId,
        nickname: p.nickname,
        role: p.role === 'INTERVIEWER' ? 'interviewer' : 'interviewee',
        avatar: getRoomAvatar(p),
        isMe: p.participantId === room.selfId,
        isReady: p.participantId === room.selfId ? isMicChecked : undefined,
        isReconnecting: p.state === 'RECONNECTING',
      }),
    )
    .sort(
      (a, b) =>
        Number(b.isMe) - Number(a.isMe) ||
        Number(a.role === 'interviewer') - Number(b.role === 'interviewer'),
    );
  const participants = roster.filter((p) => p.role === role);
  const me = participants.find((p) => p.isMe);
  function send(type: string, payload: object) {
    if (channel?.readyState === WebSocket.OPEN)
      channel.send(JSON.stringify({ type, payload }));
  }
  return (
    <WaitingRoomSpace
      interviewRole={role}
      headerRef={headerRef}
      participants={participants}
      roster={roster}
      capacity={capacity}
      title={booking?.room.title ?? '면접 대기실'}
      remainingSeconds={seconds}
      positions={room.positions}
      onMove={(move) => send('space.move', move)}
      isRoomFocused={
        !starting && !isReconnecting && !confirmingExit && panel === null
      }
      openNpc={() => setPanel('practice')}
      countdown={
        starting ? (
          <div className={styles.startCountdown}>
            <CountDown seconds={Math.max(1, seconds)} />
          </div>
        ) : undefined
      }
    >
      <button
        type='button'
        className={`${iconButton({ variant: 'filled', size: 'large' })} ${styles.memberExit}`}
        onClick={onExit}
        aria-label='면접 나가기'
      >
        <IconBracketLeftArrowRightLine />
      </button>
      {!starting && (
        <>
          <div className={styles.memberDock}>
            <MicDock
              isMicOn={micOn}
              voiceStream={micStream}
              onToggleMic={toggleMic}
            />
          </div>
          {roomMic && panel !== 'editor' && (
            <RoomVoice
              voice={voice}
              channel={channel}
              participants={room.participants}
              variant='hud'
            />
          )}
          {demo && isInterviewer && (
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
          {!isInterviewer && (
            <MemberResume
              nickname={self.nickname}
              avatar={getRoomAvatar(self)}
              headerHeight={headerHeight}
              isOpen={panel === 'document'}
              remainingSeconds={seconds}
              onOpen={() => setPanel('document')}
              onClose={() => setPanel(null)}
            />
          )}
          {panel === 'mic' && me && (
            <LocalMicTest
              roomId={roomId}
              me={me}
              mic={mic}
              onClose={() => {
                onMicChecked();
                setPanel(null);
              }}
            />
          )}
          {!isInterviewer && panel === 'practice' && (
            <NpcPracticeSheet
              isOpen
              npc={npc}
              questions={npcQuestions}
              localTimedPractice
              onClose={() => setPanel(null)}
            />
          )}
        </>
      )}
      {isInterviewer && (
        <MemberWrittenQuestions
          className={styles.documentPeek}
          roomId={roomId}
          remainingSeconds={seconds}
          starting={starting}
          isOpen={panel === 'document'}
          isEditing={panel === 'editor'}
          isReady={isMicChecked}
          intervieweeIds={room.participants
            .filter((p) => p.role === 'INTERVIEWEE')
            .map((p) => p.participantId)
            .sort()
            .join(',')}
          closesAt={startsAt ?? Infinity}
          topOffset={headerHeight}
          isReconnecting={isReconnecting}
          headerAction={
            <>
              <RoomVoice
                voice={voice}
                channel={channel}
                participants={room.participants}
                variant='inline'
              />
              <MicButton
                size='sheet'
                on={micOn}
                stream={micStream}
                onClick={toggleMic}
              />
            </>
          }
          onEdit={() => setPanel('editor')}
          onOpen={() => setPanel('document')}
          onClose={() => setPanel(null)}
        />
      )}
      {room.notice && (
        <p className={styles.memberNotice} role='alert'>
          {room.notice}
        </p>
      )}
      {isReconnecting && !isLostNoticeClosed && (
        <ConnectionLostDialog
          rejoinSeconds={free ? undefined : rejoinGraceSeconds}
          onLeave={() => {
            allowLobbyExit();
            void navigate(interviewPaths.lobbyHome);
          }}
          onConfirm={() => setIsLostNoticeClosed(true)}
        />
      )}
    </WaitingRoomSpace>
  );
}

/** 테스트 음성은 브라우저에서만 재생한다. 닫거나 서버 단계가 바뀌면 녹음을 정리한다. */
function LocalMicTest({
  roomId,
  me,
  mic,
  onClose,
}: {
  roomId: string;
  me: Participant;
  mic: RoomMicrophone;
  onClose: () => void;
}) {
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
      me={me}
      microphone={mic}
      onComplete={onClose}
      recordingSelected={recordingSelected}
      onRecordingChange={(selected) => setConsent(roomId, selected)}
    />
  );
}
