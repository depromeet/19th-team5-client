import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import {
  ScreenAnchored,
  type ScreenInset,
} from '@/components/space/ScreenAnchored';
import { interviewPaths } from '@/constants/common/paths';
import { shortcuts } from '@/constants/space/shortcuts';
import { interview01AStage } from '@/constants/space/stages';
import { useNow } from '@/hooks/common/useNow';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type {
  emptyRoom,
  RoomParticipant,
} from '@/hooks/waiting-room/roomSnapshot';
import { InterviewEndDialog } from '@/pages/interview-room/components/InterviewEndDialog';
import {
  type InterviewRoomInteractable,
  InterviewRoomScene,
} from '@/pages/interview-room/components/InterviewRoomScene';
import {
  StageCard,
  type StageCardProps,
} from '@/pages/interview-room/components/StageCard';
import { visuallyHidden } from '@/styles/a11y.css';
import type { Participant } from '@/types/waiting-room/participant';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { HudToast } from './HudToast';
import { InterviewerControls } from './InterviewerControls';
import { InterviewerEnd } from './InterviewerEnd';
import { LiveDock } from './LiveDock';
import * as styles from './LiveInterviewRoom.css';
import {
  type LiveParticipant,
  LiveParticipantsPanel,
} from './LiveParticipantsPanel';
import type { RoomVoiceState } from './RoomVoice';

type InterviewState = NonNullable<(typeof emptyRoom)['interview']>;

type LiveInterviewRoomProps = {
  roomId: string;
  onQuestion: (id: string, text: string) => void;
  onFinish: () => void;
  heading: string;
  interview: InterviewState;
  self: RoomParticipant;
  /** 서버가 알려준 면접방 사람들. 질문 받은 사람의 닉네임과 재접속 상태를 읽는다. */
  members: readonly RoomParticipant[];
  /** 3D 면접장과 참가자 목록에 쓰는 사람들 */
  participants: readonly Participant[];
  /** 내가 자리에 앉았는지. 면접이 시작되면 모두 앉은 것으로 본다. */
  isSeated: boolean;
  /** 서버가 요청을 거절했을 때의 안내 */
  notice: string;
  voice: RoomVoiceState;
  /** 내 자리에 앉는다. 서버에 착석을 보낸다. */
  onSit: () => void;
};

/** 면접실 정원. 3D 면접실의 면접자·면접관 자리 수와 같다. */
const capacity = Object.keys(interview01AStage.seats).length;

/** 앉기를 누르지 않았는데 자리에 앉게 됐을 때, 그 안내를 띄워 둘 시간(ms) */
const autoSeatToastDuration = 4000;

/**
 * 앉기 안내가 내 자리를 따라 움직일 때 비워 둘 화면 가장자리(px).
 * 위는 참여 안내 카드(top 139px · 높이 72px), 아래는 하단 독(bottom 24px · 높이 72px)과 그 위 음성 안내를 피한다.
 */
const seatPromptInset: ScreenInset = {
  top: 232,
  right: 24,
  bottom: 160,
  left: 24,
};

/** 이름 뒤에 붙일 '로'·'으로'. 받침이 없거나 ㄹ 받침이면 '로'이고, 한글로 끝나지 않으면 '(으)로'로 쓴다. */
function withRo(name: string) {
  const syllable = name.charCodeAt(name.length - 1) - 0xac00;
  if (!(syllable >= 0 && syllable < 11172)) return '(으)로';
  const finalConsonant = syllable % 28;
  return finalConsonant === 0 || finalConsonant === 8 ? '로' : '으로';
}

/** 참가자 목록은 나, 다른 면접자, 면접관 순서로 둔다. */
function listOrder({ isMe, role }: LiveParticipant) {
  if (isMe) return 0;
  return role === 'interviewee' ? 1 : 2;
}

/** 회원 면접실의 3D 장면과 역할별 진행 화면. */
export function LiveInterviewRoom({
  roomId,
  onQuestion,
  onFinish,
  heading,
  interview,
  self,
  members,
  participants,
  isSeated,
  notice,
  voice,
  onSit,
}: LiveInterviewRoomProps) {
  const navigate = useNavigate();
  const now = useNow();
  // 3D 씬이 내 자리 위 화면 좌표를 알려주면, 앉기 안내를 그 위에 띄운다.
  const [seatAnchor] = useState(createScreenAnchor);
  const [nearby, setNearby] = useState<InterviewRoomInteractable | null>(null);
  // 서 있는 채로 착석 단계를 본 뒤, 앉기를 누르지 않았는데 앉게 되면 자동으로 앉은 것이다.
  const [sawStanding, setSawStanding] = useState(false);
  const [requestedSit, setRequestedSit] = useState(false);
  const [autoSeatedAt, setAutoSeatedAt] = useState<number | null>(null);

  const { stage } = interview;
  const isFinished = stage === 'FINISHED';
  const isStanding = stage === 'SEATING' && !isSeated;
  // 내 자리 가까이 가야 앉을 수 있다. 3D를 쓸 수 없으면 씬이 늘 가까이 있다고 알린다.
  const canSit = isStanding && nearby === 'seat';
  if (isStanding && !sawStanding) setSawStanding(true);
  if (sawStanding && isSeated && !requestedSit && autoSeatedAt === null) {
    setAutoSeatedAt(now);
  }

  const sit = () => {
    setRequestedSit(true);
    onSit();
  };
  useKeyboardShortcut(shortcuts.interact, sit, canSit);

  const question =
    stage === 'INTERVIEWING' ? interview.currentQuestion : undefined;
  const isAutoSeatToastShown =
    autoSeatedAt !== null &&
    now - autoSeatedAt < autoSeatToastDuration &&
    !question &&
    !isFinished;
  const remainingSeconds =
    stage === 'INTERVIEWING' && interview.endsAt !== null
      ? Math.max(0, Math.ceil((interview.endsAt - now) / 1000))
      : null;

  const isMicOn = voice.enabled && voice.state === 'connected' && !voice.muted;
  const isMicBusy =
    voice.enabled &&
    (voice.state === 'requesting' || voice.state === 'connecting');
  // 마이크 버튼 하나로 음성에 참여하고, 참여한 뒤에는 음소거를 켜고 끄고, 연결이 끊기면 다시 연결한다.
  const toggleMic = () => {
    if (!voice.enabled || voice.state === 'failed' || voice.state === 'denied')
      voice.join();
    else voice.toggleMute();
  };

  const listedParticipants = participants
    .map(
      ({ id, nickname, role, avatar, isMe }): LiveParticipant => ({
        id,
        nickname,
        role,
        avatar,
        isMe,
        isReconnecting:
          members.find((member) => member.participantId === id)?.state ===
          'RECONNECTING',
        stream:
          self.role !== 'INTERVIEWER'
            ? undefined
            : isMe
              ? voice.microphone
              : voice.streams.find((s) => s.id === id),
        isMuted: isMe ? !isMicOn : (voice.remoteMuted[id] ?? null),
      }),
    )
    .toSorted((a, b) => listOrder(a) - listOrder(b));
  const myAvatar =
    participants.find((participant) => participant.isMe)?.avatar ?? 'boy';

  let card: StageCardProps | null = null;
  const interviewer = self.role === 'INTERVIEWER';
  if (interviewer && stage === 'SEATING') {
    card = {
      variant: 'notice',
      title: '면접자가 자리에 앉기를 기다리고 있어요',
    };
  } else if (question && !interviewer) {
    const recipient =
      question.targetParticipantId === self.participantId
        ? '나'
        : members.find(
            (member) => member.participantId === question.targetParticipantId,
          )?.nickname;
    card = {
      variant: 'question',
      captionSize: 'medium',
      // 질문에는 보낸 면접관이 없어서 '면접관'으로만 쓴다.
      caption: (
        <span className={styles.recipient}>
          면접관
          {recipient && (
            <>
              <IconArrowRightLine size={16} aria-hidden='true' />
              {`${recipient}에게`}
            </>
          )}
        </span>
      ),
      title: question.text,
    };
  } else if (stage === 'SEATING') {
    card = {
      variant: 'notice',
      title: (
        <>
          <span className={styles.myName}>{self.nickname}</span>
          {withRo(self.nickname)} 면접에 참여합니다
        </>
      ),
    };
  }

  return (
    <>
      <h2 className={visuallyHidden}>{heading}</h2>
      {!isFinished && (
        <section aria-label='3D 면접장' className={styles.scene}>
          <InterviewRoomScene
            participants={participants}
            isSeated={isSeated}
            onNearbyChange={setNearby}
            seatAnchor={seatAnchor}
          />
          {interviewer && question && (
            <p className={styles.sent} role='status'>
              {
                members.find(
                  (p) => p.participantId === question.targetParticipantId,
                )?.nickname
              }{' '}
              · {question.text}
            </p>
          )}
        </section>
      )}
      {!isFinished && isSeated && (
        <LiveParticipantsPanel
          className={
            interviewer && stage === 'INTERVIEWING'
              ? styles.interviewerParticipants
              : styles.participants
          }
          participants={listedParticipants}
          capacity={capacity}
        />
      )}
      <div className={styles.topCenter}>
        {interviewer && stage === 'INTERVIEWING' && !question && (
          <HudToast showsCheck>질문을 소리 내어 읽어 주세요</HudToast>
        )}
        {card && <StageCard {...card} />}
        {isAutoSeatToastShown && (
          <HudToast role='status' showsCheck>
            시간이 지나 자동으로 앉았어요.
          </HudToast>
        )}
        {notice && <HudToast role='alert'>{notice}</HudToast>}
      </div>
      {/* 내 자리를 찾을 수 있도록 안내는 늘 내 자리 위에 두고, 가까이 가야 누를 수 있다. */}
      {isStanding && (
        <ScreenAnchored
          anchor={seatAnchor}
          fallbackClassName={styles.seatPrompt}
          inset={seatPromptInset}
        >
          <InteractionPrompt
            shortcut={shortcuts.interact}
            label='앉기'
            disabled={!canSit}
            onClick={sit}
          />
        </ScreenAnchored>
      )}
      {interviewer && stage === 'INTERVIEWING' ? (
        <InterviewerControls
          roomId={roomId}
          selfId={self.participantId}
          members={members}
          onQuestion={onQuestion}
          onFinish={onFinish}
          dock={(button) => (
            <LiveDock
              remainingSeconds={remainingSeconds}
              isMicOn={isMicOn}
              isMicBusy={isMicBusy}
              onToggleMic={toggleMic}
              stream={voice.microphone}
              action={button}
            />
          )}
        />
      ) : (
        !isFinished && (
          <LiveDock
            className={styles.dock}
            remainingSeconds={remainingSeconds}
            isMicOn={isMicOn}
            isMicBusy={isMicBusy}
            onToggleMic={toggleMic}
          />
        )
      )}
      {isFinished && interviewer && <InterviewerEnd roomId={roomId} />}
      {isFinished && !interviewer && (
        <InterviewEndDialog
          myRole='interviewee'
          avatarImageUrl={`/images/signup/${myAvatar}.png`}
          onBackToLobby={() =>
            navigate(interviewPaths.lobbyHome, { replace: true })
          }
        />
      )}
    </>
  );
}
