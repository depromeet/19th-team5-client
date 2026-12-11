import { useReducer, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { IconIdCard } from '@/assets/icons';
import { CountDown } from '@/components/common/CountDown';
import { GNB } from '@/components/common/GNB';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import {
  ScreenAnchored,
  type ScreenInset,
} from '@/components/space/ScreenAnchored';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { shortcuts } from '@/constants/space/shortcuts';
import { useNetworkStatus } from '@/hooks/common/useNetworkStatus';
import { useNow } from '@/hooks/common/useNow';
import { useBookedRoom } from '@/hooks/reservation/useBookedRoom';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import { useRoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';
import { interviewMock, mockCountdowns } from '@/mocks/interview/interview';
import { candidates } from '@/mocks/question-sheet/candidates';
import { interviewerPreviewCandidates } from '@/mocks/question-sheet/interviewerPreview';
import { myAttachmentCount, myResume } from '@/mocks/waiting-room/myResume';
import { npc, npcQuestions } from '@/mocks/waiting-room/npc';
import { getRoomParticipants } from '@/mocks/waiting-room/participants';
import { useQuestionSheetStore } from '@/stores/question-sheet/questionSheetStore';
import { visuallyHidden } from '@/styles/a11y.css';
import type { InterviewRole } from '@/types/interview/interview';
import { isFinishedQuestion } from '@/utils/question-sheet/questionDraft';
import {
  formatRoomTime,
  interviewDuration,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { ConnectionLostDialog } from './components/ConnectionLostDialog';
import { DocumentPeek, ResumePreview } from './components/DocumentPeek';
import { InterviewerOnboarding } from './components/InterviewerOnboarding';
import { InterviewerQuestionPeek } from './components/InterviewerQuestionPeek';
import { InterviewerWaitingRoomScene } from './components/InterviewerWaitingRoomScene';
import { MemberWaitingRoom } from './components/MemberWaitingRoom';
import { MicDock } from './components/MicDock';
import { MicPermissionDialog } from './components/MicPermissionDialog';
import { MicTestDialog } from './components/MicTestDialog';
import { MyResumeOverlay } from './components/MyResumeOverlay';
import { NpcPracticeSheet } from './components/NpcPracticeSheet';
import { ParticipantsPanel } from './components/ParticipantsPanel';
import { RoomStatus } from './components/RoomStatus';
import { WaitingRoomOnboarding } from './components/WaitingRoomOnboarding';
import {
  type WaitingRoomInteractable,
  WaitingRoomScene,
} from './components/WaitingRoomScene';
import * as styles from './WaitingRoomPage.css';

type WaitingRoomProps = {
  interviewId: string;
  interviewRole: InterviewRole;
  title: string;
  untilStart: number;
  lobbyPath: string;
};
type WaitingRoomEntryProps = Pick<WaitingRoomProps, 'interviewId'>;

/** 면접 시작 몇 초 전부터 카운트다운을 띄울지. 0초가 되면 면접방으로 들어간다. */
const startCountdownSeconds = 3;

export function WaitingRoomPage() {
  const { interviewId = '' } = useParams();
  if (!offlineAuth) return <MemberWaitingRoom roomId={interviewId} />;
  // 로컬 디자인 확인용 방. 실제 예약·서버 방과 분리하고 자동 입장은 진행하지 않는다.
  if (
    interviewId === 'ui-preview' ||
    interviewId === 'ui-preview-interviewer'
  ) {
    return (
      <WaitingRoom
        key={interviewId}
        interviewId={interviewId}
        interviewRole={
          interviewId === 'ui-preview-interviewer'
            ? 'interviewer'
            : 'interviewee'
        }
        title='대기실 미리보기'
        untilStart={10 * 60}
        lobbyPath='/lobby'
      />
    );
  }
  return <ReservedWaitingRoom key={interviewId} interviewId={interviewId} />;
}

function ReservedWaitingRoom({ interviewId }: WaitingRoomEntryProps) {
  const { room, reservation } = useBookedRoom(interviewId);
  const now = useNow();
  if (
    !room ||
    !reservation ||
    now < room.startsAt - waitingRoomLeadTime ||
    now >= room.startsAt + interviewDuration
  ) {
    return <Navigate to={reservationPaths.room(interviewId)} replace />;
  }
  if (now >= room.startsAt) {
    return <Navigate to={interviewPaths.interviewRoom(interviewId)} replace />;
  }
  return (
    <WaitingRoom
      interviewId={interviewId}
      interviewRole={reservation.role}
      title={`${formatRoomTime(room.startsAt)} ${room.title}`}
      untilStart={Math.ceil((room.startsAt - now) / 1000)}
      lobbyPath='/lobby'
    />
  );
}

/**
 * 말 걸기 안내가 김대리를 따라 움직일 때 비워 둘 화면 가장자리(px).
 * 위는 방 상태 표시(top 24px · 높이 약 60px), 아래는 마이크 독(bottom 32px · 높이 약 72px)을 피한다.
 */
const npcPromptInset: ScreenInset = {
  top: 96,
  right: 24,
  bottom: 120,
  left: 24,
};

/**
 * 역할마다 따로 쓰는 대기실. 면접자는 김대리가 있는 면접자 대기실에서, 면접관은 김대리가 없는
 * 면접관 대기실에서 기다린다. 공통으로 마이크 테스트, 같은 역할 참가자, 남은 시간, 연결 끊김을 다루고,
 * 면접자는 김대리와 연습하고 내 자소서를 본다. 면접관은 미리 작성한 질문지를 읽기만 한다.
 */
function WaitingRoom({
  interviewId,
  interviewRole: role,
  title,
  untilStart,
  lobbyPath,
}: WaitingRoomProps) {
  const navigate = useNavigate();
  const [isMicReady, setIsMicReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  // 마이크는 꺼진 채로 들어오지만, 마이크 테스트 동안에는 목소리 크기를 보여주려고 입력을 받는다.
  const microphone = useRoomMicrophone({ isTesting: !isMicReady });
  const isOnline = useNetworkStatus();
  // 다시 연결하기: 실시간 연결이 없는 프로토타입에서는 연결 상태를 다시 읽기만 한다.
  const [, recheckConnection] = useReducer((count: number) => count + 1, 0);
  const [nearby, setNearby] = useState<WaitingRoomInteractable | null>(null);
  // 3D 씬이 김대리 머리 위 화면 좌표를 알려주면, 말 걸기 안내를 그 위에 띄운다.
  const [npcAnchor] = useState(createScreenAnchor);
  const [panel, setPanel] = useState<'npc' | 'document' | null>(null);
  // 카운트다운은 한 번 시작하면 남은 시간이 다시 늘어도 멈추지 않는다.
  const [countdownFrom, setCountdownFrom] = useState<number | null>(null);
  if (countdownFrom === null && untilStart <= startCountdownSeconds) {
    setCountdownFrom(Math.max(1, untilStart));
  }
  const isStarting = countdownFrom !== null;

  const isInterviewer = role === 'interviewer';
  // 대기실이 역할마다 따로 있어서 같은 역할 참가자만 보여준다.
  const participants = getRoomParticipants(role, isMicReady).filter(
    (participant) => participant.role === role,
  );
  const isMicOn = microphone.status === 'live' && !microphone.isMuted;
  // 다이얼로그·시트가 하나도 없을 때만 단축키와 상호작용 안내를 쓴다.
  const isRoomFocused =
    isMicReady && onboardingDone && panel === null && isOnline && !isStarting;
  const canTalkToNpc = nearby === 'npc';
  const questionSheet = useQuestionSheetStore(
    (state) => state.sheets[interviewId],
  );
  const roomCandidates =
    interviewId === 'ui-preview-interviewer'
      ? interviewerPreviewCandidates
      : candidates;
  const questionsByCandidate = Object.fromEntries(
    roomCandidates.map(({ id }) => [
      id,
      (questionSheet?.[id] ?? []).filter(isFinishedQuestion),
    ]),
  );

  const openNpc = () => setPanel('npc');
  const openDocument = () => setPanel('document');
  const closePanel = () => setPanel(null);
  const leaveRoom = () => navigate(lobbyPath);
  // 역할은 예약에서 정해지므로 주소에 싣지 않는다. 대기실로 뒤로 가지 않도록 기록을 바꾼다.
  const enterInterviewRoom = () =>
    navigate(interviewPaths.interviewRoom(interviewId), { replace: true });

  useKeyboardShortcut(
    shortcuts.interact,
    openNpc,
    isRoomFocused && canTalkToNpc,
  );

  return (
    <>
      <SpaceShell
        header={<GNB variant='waiting' labels={gnbLabels.waiting} />}
        scene={
          isInterviewer ? (
            <InterviewerWaitingRoomScene
              participants={participants}
              canMove={isRoomFocused}
            />
          ) : (
            <WaitingRoomScene
              participants={participants}
              canMove={isRoomFocused}
              onNearbyChange={setNearby}
              npcAnchor={npcAnchor}
            />
          )
        }
      >
        <h1 className={visuallyHidden}>
          {isInterviewer ? '면접관 대기실' : '면접 대기실'}
        </h1>
        {isStarting ? (
          <div className={styles.startCountdown}>
            <CountDown
              seconds={countdownFrom}
              onComplete={enterInterviewRoom}
            />
          </div>
        ) : (
          <ParticipantsPanel
            className={styles.participants}
            participants={participants}
            capacity={interviewMock.headcount[role]}
          />
        )}
        <RoomStatus
          className={styles.status}
          title={title}
          remainingSeconds={untilStart}
        />
        {/* 김대리를 지나치지 않도록 안내는 늘 김대리 머리 위에 두고, 가까이 가야 누를 수 있다.
            면접관 대기실에는 김대리가 없다. */}
        {isRoomFocused && !isInterviewer && (
          <ScreenAnchored
            anchor={npcAnchor}
            fallbackClassName={styles.npcPrompt}
            inset={npcPromptInset}
          >
            <InteractionPrompt
              shortcut={shortcuts.interact}
              label='김대리에게 말 걸기'
              disabled={!canTalkToNpc}
              onClick={openNpc}
            />
          </ScreenAnchored>
        )}
        {!isStarting && (
          <MicDock
            className={styles.dock}
            isMicOn={isMicOn}
            voiceStream={microphone.stream}
            onToggleMic={
              microphone.status === 'live'
                ? microphone.toggleMute
                : microphone.retry
            }
          />
        )}
        {!isStarting &&
          (isInterviewer ? (
            <InterviewerQuestionPeek
              className={styles.documentPeek}
              candidates={roomCandidates}
              counts={Object.fromEntries(
                Object.entries(questionsByCandidate).map(([id, questions]) => [
                  id,
                  questions.length,
                ]),
              )}
              onOpen={openDocument}
            />
          ) : (
            <DocumentPeek
              className={styles.documentPeek}
              icon={<IconIdCard aria-hidden='true' />}
              headerIcon={
                <IconIdCard width={20} height={20} aria-hidden='true' />
              }
              label='내 자소서'
              title={`자기소개서 ${myResume.resume.length}문항`}
              description={`이력·포트폴리오 ${myAttachmentCount}개 · 면접관에게 공유됨`}
              preview={
                myResume.resume[0] && (
                  <ResumePreview
                    question={`Q1. ${myResume.resume[0].question}`}
                    answer={myResume.resume[0].answer}
                  />
                )
              }
              onOpenDetail={openDocument}
            />
          ))}
      </SpaceShell>

      {/* 카운트다운이 시작되면 다이얼로그·시트를 모두 닫아 숫자가 가려지지 않게 한다. */}
      <MicTestDialog
        isOpen={!isStarting && !isMicReady && !microphone.isPermissionDenied}
        microphone={microphone}
        onComplete={() => setIsMicReady(true)}
      />
      {isMicReady &&
        !onboardingDone &&
        !isStarting &&
        (isInterviewer ? (
          <InterviewerOnboarding onClose={() => setOnboardingDone(true)} />
        ) : (
          <WaitingRoomOnboarding onClose={() => setOnboardingDone(true)} />
        ))}
      <MicPermissionDialog
        isOpen={!isStarting && !isMicReady && microphone.isPermissionDenied}
        isChecking={microphone.status === 'requesting'}
        onRetry={microphone.retry}
      />
      {!isInterviewer && !isStarting && (
        <NpcPracticeSheet
          isOpen={panel === 'npc'}
          npc={npc}
          questions={npcQuestions}
          onClose={closePanel}
        />
      )}
      {isInterviewer ? (
        <WrittenQuestionsOverlay
          isOpen={!isStarting && panel === 'document'}
          questionsByCandidate={questionsByCandidate}
          candidates={roomCandidates}
          remainingSeconds={untilStart}
          onClose={closePanel}
        />
      ) : (
        <MyResumeOverlay
          isOpen={!isStarting && panel === 'document'}
          resume={myResume}
          remainingSeconds={untilStart}
          onClose={closePanel}
        />
      )}
      {!isOnline && (
        <ConnectionLostDialog
          rejoinSeconds={mockCountdowns.rejoin}
          onLeave={leaveRoom}
          onReconnect={recheckConnection}
        />
      )}
    </>
  );
}
