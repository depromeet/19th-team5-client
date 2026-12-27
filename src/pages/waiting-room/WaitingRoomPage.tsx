import { useReducer, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { offlineAuth } from '@/apis/client';
import { CountDown } from '@/components/common/CountDown';
import { QuestionSheetOverlay } from '@/components/question-sheet/QuestionSheetOverlay';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { useNetworkStatus } from '@/hooks/common/useNetworkStatus';
import { useNow } from '@/hooks/common/useNow';
import { useBookedRoom } from '@/hooks/reservation/useBookedRoom';
import { useRoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';
import { interviewMock, mockCountdowns } from '@/mocks/interview/interview';
import { candidates as mockCandidates } from '@/mocks/question-sheet/candidates';
import { myResume } from '@/mocks/waiting-room/myResume';
import { npc, npcQuestions } from '@/mocks/waiting-room/npc';
import { getRoomParticipants } from '@/mocks/waiting-room/participants';
import { useQuestionSheetStore } from '@/stores/question-sheet/questionSheetStore';
import { useRecordingConsentStore } from '@/stores/waiting-room/recordingConsentStore';
import type { InterviewRole } from '@/types/interview/interview';
import { isFinishedQuestion } from '@/utils/question-sheet/questionDraft';
import {
  formatRoomTime,
  interviewDuration,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import { ConnectionLostDialog } from './components/ConnectionLostDialog';
import { InterviewerQuestionPeek } from './components/InterviewerQuestionPeek';
import { MemberWaitingRoom } from './components/MemberWaitingRoom';
import { MicDock } from './components/MicDock';
import { MicPermissionDialog } from './components/MicPermissionDialog';
import { MicTestDialog } from './components/MicTestDialog';
import { MyResumeOverlay } from './components/MyResumeOverlay';
import { NpcPracticeSheet } from './components/NpcPracticeSheet';
import { ResumePeek } from './components/ResumePeek';
import { WaitingRoomSpace } from './components/WaitingRoomSpace';
import * as styles from './WaitingRoomPage.css';

type WaitingRoomProps = {
  interviewId: string;
  interviewRole: InterviewRole;
  title: string;
  untilStart: number;
  startsAt: number;
  lobbyPath: string;
};
type WaitingRoomEntryProps = Pick<WaitingRoomProps, 'interviewId'>;

/** 면접 시작 몇 초 전부터 카운트다운을 띄울지. 0초가 되면 면접방으로 들어간다. */
const startCountdownSeconds = 3;

export function WaitingRoomPage() {
  const { interviewId = '' } = useParams();
  if (!offlineAuth) return <MemberWaitingRoom roomId={interviewId} />;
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
      startsAt={room.startsAt}
      lobbyPath='/lobby'
    />
  );
}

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
  startsAt,
  lobbyPath,
}: WaitingRoomProps) {
  const navigate = useNavigate();
  const [isMicReady, setIsMicReady] = useState(false);
  // 마이크는 꺼진 채로 들어오지만, 마이크 테스트 동안에는 목소리 크기를 보여주려고 입력을 받는다.
  const microphone = useRoomMicrophone({ isTesting: !isMicReady });
  const isOnline = useNetworkStatus();
  const recordingSelected = useRecordingConsentStore(
    (state) => state.consents[interviewId] ?? false,
  );
  const setConsent = useRecordingConsentStore((state) => state.setConsent);
  // 다시 연결하기: 실시간 연결이 없는 프로토타입에서는 연결 상태를 다시 읽기만 한다.
  const [, recheckConnection] = useReducer((count: number) => count + 1, 0);
  const [panel, setPanel] = useState<'npc' | 'document' | 'editor' | null>(
    null,
  );
  // 카운트다운은 한 번 시작하면 남은 시간이 다시 늘어도 멈추지 않는다.
  const [countdownFrom, setCountdownFrom] = useState<number | null>(null);
  if (countdownFrom === null && untilStart <= startCountdownSeconds) {
    setCountdownFrom(Math.max(1, untilStart));
  }
  const isStarting = countdownFrom !== null;

  const isInterviewer = role === 'interviewer';
  const canEdit = isInterviewer && isMicReady && !isStarting && isOnline;
  const [editingCandidateId, setEditingCandidateId] = useState<string>();
  const openEditor = (candidateId?: string) => {
    if (!canEdit) return;
    setEditingCandidateId(candidateId);
    setPanel('editor');
  };
  // 대기실이 역할마다 따로 있어서 같은 역할 참가자만 보여준다.
  const roster = getRoomParticipants(role, isMicReady);
  const participants = roster.filter(
    (participant) => participant.role === role,
  );
  // 모의 면접자 A·B는 면접장에 앉는 순서와 같다.
  const interviewees = roster.filter((p) => p.role === 'interviewee');
  const candidates = mockCandidates.map((candidate, index) => ({
    ...candidate,
    avatar: interviewees[index]?.avatar,
  }));
  const me = participants.find((participant) => participant.isMe);
  const isMicOn = microphone.status === 'live' && !microphone.isMuted;
  // 다이얼로그·시트가 하나도 없을 때만 단축키와 상호작용 안내를 쓴다.
  const isRoomFocused = isMicReady && panel === null && isOnline && !isStarting;
  const questionSheet = useQuestionSheetStore(
    (state) => state.sheets[interviewId],
  );
  const questionsByCandidate = Object.fromEntries(
    candidates.map(({ id }) => [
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

  return (
    <>
      <WaitingRoomSpace
        interviewRole={role}
        participants={participants}
        capacity={interviewMock.headcount[role]}
        title={title}
        remainingSeconds={untilStart}
        isRoomFocused={isRoomFocused}
        openNpc={openNpc}
        countdown={
          isStarting && countdownFrom !== null ? (
            <div className={styles.startCountdown}>
              <CountDown
                seconds={countdownFrom}
                onComplete={enterInterviewRoom}
              />
            </div>
          ) : undefined
        }
      >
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
              candidates={candidates}
              counts={Object.fromEntries(
                Object.entries(questionsByCandidate).map(([id, questions]) => [
                  id,
                  questions.length,
                ]),
              )}
              onOpen={openDocument}
              onEdit={canEdit ? () => openEditor() : undefined}
              missingQuestions={candidates.some(
                ({ id }) => !questionsByCandidate[id].length,
              )}
              isDetailOpen={panel === 'document' || panel === 'editor'}
            />
          ) : (
            <ResumePeek resume={myResume} onOpenDetail={openDocument} />
          ))}
      </WaitingRoomSpace>

      {/* 카운트다운이 시작되면 다이얼로그·시트를 모두 닫아 숫자가 가려지지 않게 한다. */}
      {me && (
        <MicTestDialog
          isOpen={!isStarting && !isMicReady && !microphone.isPermissionDenied}
          me={me}
          microphone={microphone}
          onComplete={() => setIsMicReady(true)}
          recordingSelected={recordingSelected}
          onRecordingChange={(selected) => setConsent(interviewId, selected)}
        />
      )}
      <MicPermissionDialog
        isOpen={!isStarting && !isMicReady && microphone.isPermissionDenied}
        isChecking={microphone.status === 'requesting'}
        onRetry={microphone.retry}
        retryLabel='다시 테스트 하기'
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
          candidates={candidates}
          remainingSeconds={untilStart}
          onClose={closePanel}
          onEdit={canEdit ? openEditor : undefined}
        />
      ) : (
        <MyResumeOverlay
          isOpen={!isStarting && panel === 'document'}
          resume={myResume}
          remainingSeconds={untilStart}
          onClose={closePanel}
        />
      )}
      {canEdit && panel === 'editor' && (
        <QuestionSheetOverlay
          isOpen
          interviewId={interviewId}
          candidates={candidates}
          initialCandidateId={editingCandidateId}
          closesAt={startsAt - startCountdownSeconds * 1000}
          timerLabel='면접 시작까지'
          remainingSeconds={untilStart}
          exitLabel='대기실로 돌아가기'
          finishDescription='면접 시작 전까지 질문을 수정하거나 추가할 수 있어요.'
          onClose={closePanel}
        />
      )}
      {!isOnline && (
        <ConnectionLostDialog
          rejoinSeconds={mockCountdowns.rejoin}
          onLeave={leaveRoom}
          onConfirm={recheckConnection}
        />
      )}
    </>
  );
}
