import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import interviewCompleteGif from '@/assets/gifs/interviewComplete.gif';
import { Toast } from '@/components/common/Toast';
import { multiline } from '@/components/common/Toast.css';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import {
  ScreenAnchored,
  type ScreenInset,
} from '@/components/space/ScreenAnchored';
import { interviewPaths } from '@/constants/common/paths';
import { shortcuts } from '@/constants/space/shortcuts';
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
import { InterviewerControls } from './InterviewerControls';
import { InterviewerEnd } from './InterviewerEnd';
import { InterviewerFinishDialog } from './InterviewerFinishDialog';
import { LiveDock } from './LiveDock';
import * as styles from './LiveInterviewRoom.css';
import {
  type LiveParticipant,
  LiveParticipantsPanel,
} from './LiveParticipantsPanel';
import type { RoomVoiceState } from './RoomVoice';

type InterviewState = NonNullable<(typeof emptyRoom)['interview']>;

type LiveInterviewRoomProps = {
  connected: boolean;
  confirmingExit: boolean;
  onRequestExit: () => void;
  onCancelExit: () => void;
  roomId: string;
  capacity: number | undefined;
  free: boolean;
  onQuestion: (id: string, text: string) => boolean;
  onFinish: () => void;
  heading: string;
  interview: InterviewState;
  interviewErrorCount: number;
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

/** 앉기를 누르지 않았는데 자리에 앉게 됐을 때, 그 안내를 띄워 둘 시간(ms) */
const autoSeatToastDuration = 4000;

/** 면접 시간(ms). 착석 단계가 시작된 때부터 30분이며 착석 시간을 포함한다(정책 INT-07). */
const interviewDuration = 30 * 60_000;

/** 면접관이 질문을 보낸 뒤 소리 내어 읽으라는 안내를 띄워 둘 시간(ms) */
const readAloudToastDuration = 4000;

/** 면접자 화면에 받은 질문을 띄워 둘 시간(ms) */
const questionCardDuration = 3000;

/** 면접 시작 후 이 시간(ms)이 지나기 전에 끝내려 하면 시안의 「15분 전」 확인창을 띄운다. */
const earlyFinishWindow = 15 * 60_000;

/**
 * 앉기 안내가 내 자리를 따라 움직일 때 비워 둘 화면 가장자리(px).
 * 위는 참여 안내(top 34px · 높이 50px), 아래는 하단 독(bottom 24px · 높이 72px)과 그 위 음성 안내를 피한다.
 */
const seatPromptInset: ScreenInset = {
  top: 108,
  right: 24,
  bottom: 160,
  left: 24,
};

/** 참가자 목록은 면접자, 면접관 순서로 두고 같은 역할 안에서는 나를 앞에 둔다. */
function listOrder({ isMe, role }: LiveParticipant) {
  return (role === 'interviewee' ? 0 : 2) + (isMe ? 0 : 1);
}

/** 회원 면접실의 3D 장면과 역할별 진행 화면. */
export function LiveInterviewRoom({
  connected,
  confirmingExit,
  onRequestExit,
  onCancelExit,
  roomId,
  capacity,
  free,
  onQuestion,
  onFinish,
  heading,
  interview,
  interviewErrorCount,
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
  // 이번 질문의 저장 결과를 기다리는 동안 다음 질문을 막는다.
  const [sent, setSent] = useState<{
    at: number;
    targetParticipantId: string;
    text: string;
    previousQuestion: InterviewState['currentQuestion'];
    errorCount: number;
    pending: boolean;
  } | null>(null);

  const { stage } = interview;
  const isFinished = stage === 'FINISHED';
  const isStanding = stage === 'SEATING' && !isSeated;
  // 내 자리 가까이 가야 앉을 수 있다. 3D를 쓸 수 없으면 씬이 늘 가까이 있다고 알린다.
  const canMove = connected && !confirmingExit;
  const canSit = canMove && isStanding && nearby === 'seat';
  if (isStanding && !sawStanding) setSawStanding(true);
  if (
    sawStanding &&
    isSeated &&
    interview.autoSeated &&
    !requestedSit &&
    autoSeatedAt === null
  ) {
    setAutoSeatedAt(now);
  }

  const sit = () => {
    setRequestedSit(true);
    onSit();
  };
  useKeyboardShortcut(shortcuts.interact, sit, canSit);

  const question =
    stage === 'INTERVIEWING' ? interview.currentQuestion : undefined;
  const interviewer = self.role === 'INTERVIEWER';
  const questionExpiresAt =
    question && !interviewer
      ? question.receivedAt + questionCardDuration
      : null;
  const [expiredQuestionAt, setExpiredQuestionAt] = useState<number | null>(
    null,
  );
  useEffect(() => {
    if (questionExpiresAt === null) return;
    const timer = window.setTimeout(
      () => setExpiredQuestionAt(questionExpiresAt),
      Math.max(0, questionExpiresAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [questionExpiresAt]);
  const isQuestionShown =
    questionExpiresAt !== null && questionExpiresAt !== expiredQuestionAt;
  const isAutoSeatToastShown =
    autoSeatedAt !== null &&
    now - autoSeatedAt < autoSeatToastDuration &&
    !question &&
    !isFinished;
  if (sent && (!connected || stage !== 'INTERVIEWING')) {
    setSent(null);
  } else if (sent?.pending) {
    if (sent.errorCount !== interviewErrorCount) {
      setSent(null);
    } else if (
      question &&
      question !== sent.previousQuestion &&
      (!question.askTime ||
        question.askTime !== sent.previousQuestion?.askTime) &&
      question.interviewerParticipantId === self.participantId &&
      question.targetParticipantId === sent.targetParticipantId &&
      question.text === sent.text
    ) {
      setSent({ ...sent, pending: false });
    }
  }
  const isSending = sent?.pending ?? false;
  const isReadAloudToastShown =
    sent !== null && now - sent.at < readAloudToastDuration;
  // 진행 중 처음 접속해 착석 신호가 없을 때만 INT-07의 고정 30분을 기준으로 역산한다.
  const startedAt =
    interview.seatingStartedAt ??
    (interview.endsAt === null ? null : interview.endsAt - interviewDuration);
  const isEarlyFinish =
    stage !== 'INTERVIEWING' ||
    startedAt === null ||
    now - startedAt < earlyFinishWindow;
  const sendQuestion = (id: string, text: string) => {
    if (!connected || isSending || !onQuestion(id, text)) return;
    setSent({
      at: Date.now(),
      targetParticipantId: id,
      text,
      previousQuestion: question,
      errorCount: interviewErrorCount,
      pending: true,
    });
  };
  // 면접자는 착석 단계부터 면접이 끝날 때까지 남은 시간을 본다.
  const interviewEndsAt =
    stage === 'INTERVIEWING'
      ? interview.endsAt
      : stage === 'SEATING' &&
          !interviewer &&
          interview.seatingStartedAt !== null
        ? interview.seatingStartedAt + interviewDuration
        : null;
  const remainingSeconds =
    interviewEndsAt !== null
      ? Math.max(0, Math.ceil((interviewEndsAt - now) / 1000))
      : null;

  const isMicOn = voice.enabled && voice.state === 'connected' && !voice.muted;
  const isMicBusy =
    voice.enabled &&
    (voice.state === 'requesting' || voice.state === 'connecting');
  // 마이크 버튼 하나로 음성에 참여하고, 참여한 뒤에는 음소거를 켜고 끄고, 연결이 끊기면 다시 연결한다.
  // 다시 연결할 때는 마이크를 켜려고 누른 것이므로 켠 채로 참여한다.
  const toggleMic = () => {
    if (!voice.enabled || voice.state === 'failed' || voice.state === 'denied')
      voice.join({ muted: false });
    else voice.toggleMute();
  };

  // 서버는 처음 들어올 때 음소거한 사람만 알려 준다. 목소리가 오는 사람은 알림이 없으면 켜진 것으로 본다.
  const remoteMutedOf = (id: string) =>
    voice.remoteMuted[id] ??
    (voice.streams.some((stream) => stream.id === id) ? false : null);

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
        // 다른 사람 음성 스트림의 id는 그 사람의 participantId다.
        stream: isMe
          ? voice.microphone
          : voice.streams.find((s) => s.id === id),
        isMuted: isMe ? !isMicOn : remoteMutedOf(id),
      }),
    )
    .toSorted((a, b) => listOrder(a) - listOrder(b));

  const nicknameOf = (participantId: string | undefined) =>
    members.find((member) => member.participantId === participantId)?.nickname;

  let card: StageCardProps | null = null;
  if (interviewer && stage === 'SEATING') {
    card = {
      variant: 'notice',
      title: '면접자가 자리에 앉기를 기다리고 있어요',
    };
  } else if (question && isQuestionShown) {
    const isForMe = question.targetParticipantId === self.participantId;
    const asker = nicknameOf(question.interviewerParticipantId);
    const target = nicknameOf(question.targetParticipantId);
    card = {
      variant: 'question',
      captionSize: 'large',
      tone: isForMe ? 'highlight' : 'dimmed',
      // 예) 면접관 느긋한 여우 → 나에게 질문 · 면접관 느긋한 여우 → 면접자 조용한 고래에게 질문
      caption: (
        <span className={styles.recipient}>
          {asker ? `면접관 ${asker}` : '면접관'}
          {(isForMe || target) && (
            <>
              <IconArrowRightLine
                className={styles.arrow}
                size={16}
                aria-hidden='true'
              />
              <span>
                {isForMe ? (
                  <span className={styles.me}>나</span>
                ) : (
                  `면접자 ${target}`
                )}
                에게 질문
              </span>
            </>
          )}
        </span>
      ),
      title: question.text,
    };
  }

  return (
    <>
      <h2 className={visuallyHidden}>{heading}</h2>
      {!isFinished && (
        <section aria-label='3D 면접장' className={styles.scene}>
          <InterviewRoomScene
            canMove={canMove}
            participants={participants}
            isSeated={isSeated}
            onNearbyChange={setNearby}
            seatAnchor={seatAnchor}
          />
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
      <div
        className={
          // 면접관은 착석을 기다리는 카드만 조금 아래에 두고, 면접 중 안내는 면접자와 같이 맨 위에 띄운다.
          interviewer && stage !== 'INTERVIEWING'
            ? styles.topCenter
            : [styles.topCenter, styles.intervieweeTopCenter].join(' ')
        }
      >
        {interviewer && stage === 'INTERVIEWING' && isReadAloudToastShown && (
          <Toast role='status' showsCheck>
            질문을 소리 내어 읽어 주세요
          </Toast>
        )}
        {!interviewer && stage === 'SEATING' && (
          <Toast role='status' showsCheck>
            {self.nickname}님으로 면접에 참여합니다
          </Toast>
        )}
        {card && <StageCard {...card} />}
        {isAutoSeatToastShown && (
          <Toast role='status' showsCheck>
            1분이 지나 자동으로 앉았어요.
          </Toast>
        )}
        {notice && (
          <Toast role='alert' className={multiline}>
            {notice}
          </Toast>
        )}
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
          isSending={isSending}
          onQuestion={sendQuestion}
          onExit={onRequestExit}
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
            stream={voice.microphone}
          />
        )
      )}
      {interviewer && !isFinished && (
        <InterviewerFinishDialog
          isOpen={confirmingExit}
          isEarly={isEarlyFinish}
          onContinue={onCancelExit}
          onFinish={() => {
            if (!connected || isEarlyFinish) return;
            onCancelExit();
            onFinish();
          }}
        />
      )}
      {isFinished && interviewer && (
        <InterviewerEnd roomId={roomId} free={free} />
      )}
      {isFinished && !interviewer && (
        <InterviewEndDialog
          myRole='interviewee'
          avatarImageUrl={interviewCompleteGif}
          imageFit='illustration'
          onBackToLobby={() =>
            navigate(interviewPaths.lobbyHome, { replace: true })
          }
        />
      )}
    </>
  );
}
