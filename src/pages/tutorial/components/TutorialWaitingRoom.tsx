import { useEffect, useRef, useState } from 'react';
import { Timer } from '@/components/common/Timer';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { SpaceShell } from '@/components/space/SpaceShell';
import { useCountdown } from '@/hooks/common/useCountdown';
import { customQuestions } from '@/mocks/interview-room/questions';
import { npcQuestions } from '@/mocks/waiting-room/npc';
import { InterviewerQuestionPeek } from '@/pages/waiting-room/components/InterviewerQuestionPeek';
import { InterviewerWaitingRoomScene } from '@/pages/waiting-room/components/InterviewerWaitingRoomScene';
import { MicDock } from '@/pages/waiting-room/components/MicDock';
import { MyResumeOverlay } from '@/pages/waiting-room/components/MyResumeOverlay';
import { NpcPracticeSheet } from '@/pages/waiting-room/components/NpcPracticeSheet';
import { ParticipantsPanel } from '@/pages/waiting-room/components/ParticipantsPanel';
import { ResumePeek } from '@/pages/waiting-room/components/ResumePeek';
import { RoomStatus } from '@/pages/waiting-room/components/RoomStatus';
import {
  type WaitingRoomInteractable,
  WaitingRoomScene,
} from '@/pages/waiting-room/components/WaitingRoomScene';
import * as room from '@/pages/waiting-room/WaitingRoomPage.css';
import type { InterviewRole } from '@/types/interview/interview';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import {
  practiceNpc,
  practiceResume,
  tutorialCandidates,
  tutorialParticipants,
} from '../tutorialData';
import { CoachMark } from './CoachMark';
import { PracticePrompt } from './PracticePrompt';
import { TutorialBar } from './TutorialBar';
import * as styles from './TutorialWaitingRoom.css';

type Step = 'time' | 'document' | 'npc' | 'practice';
const counts = Object.fromEntries(
  tutorialCandidates.map(({ id }) => [id, customQuestions[id].length]),
);
const practiceQuestions = npcQuestions.slice(1, 2);

function PracticeTimer({
  paused,
  onFinish,
}: {
  paused: boolean;
  onFinish: () => void;
}) {
  const [remaining, setRemaining] = useState(30);
  const remainingMs = useRef(30_000);
  // 종료 확인창이 떠 있는 시간은 30초 연습 시간에 포함하지 않는다.
  useEffect(() => {
    if (paused) return;
    const end = Date.now() + remainingMs.current;
    const interval = window.setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    }, 1000);
    return () => {
      window.clearInterval(interval);
      remainingMs.current = Math.max(0, end - Date.now());
    };
  }, [paused]);
  useEffect(() => {
    if (!paused && remaining === 0) onFinish();
  }, [remaining, paused, onFinish]);
  return (
    <Timer
      seconds={remaining}
      label='남은 연습 시간'
      className={styles.timer}
    />
  );
}

export function TutorialWaitingRoom({
  role,
  onSkip,
  onEnter,
}: {
  role: InterviewRole;
  onSkip: () => void;
  onEnter: () => void;
}) {
  const interviewee = role === 'interviewee';
  const [step, setStep] = useState<Step>(interviewee ? 'time' : 'document');
  const [detail, setDetail] = useState(false);
  const [anchor] = useState(createScreenAnchor);
  const [nearby, setNearby] = useState<WaitingRoomInteractable | null>(null);
  const [participants] = useState(() => tutorialParticipants(role));
  const [startedAt] = useState(Date.now);
  const remaining = useCountdown(10 * 60, startedAt);
  const documents = step === 'document';
  const openDetail = () => setDetail(true);
  const closeDetail = () => setDetail(false);

  return (
    <>
      <TutorialBar role={role} current={0} onSkip={onSkip} />
      <SpaceShell
        header={null}
        scene={
          interviewee ? (
            <WaitingRoomScene
              participants={participants}
              canMove={step === 'npc'}
              onNearbyChange={setNearby}
              npcAnchor={anchor}
            />
          ) : (
            <InterviewerWaitingRoomScene
              participants={participants}
              canMove={false}
            />
          )
        }
      >
        <ParticipantsPanel
          className={styles.participants}
          participants={participants}
          capacity={participants.length}
        />
        <CoachMark
          open={step === 'time'}
          interviewRole={role}
          step={1}
          title='남은 시간을 확인해주세요'
          description='대기실은 면접 시작 10분 전에 열려요. 면접 시작까지 남은 시간은 여기서 확인해주세요.'
          onNext={() => setStep('document')}
        >
          <RoomStatus
            className={styles.status}
            title='연습 대기실'
            remainingSeconds={remaining}
          />
        </CoachMark>
        <div inert className={styles.micPreview}>
          <MicDock
            className={room.dock}
            isMicOn={false}
            onToggleMic={() => {}}
          />
        </div>
        <CoachMark
          open={documents && !detail}
          interviewRole={role}
          step={interviewee ? 2 : 1}
          total={interviewee ? 3 : 1}
          title={
            interviewee ? '내 서류를 확인해주세요' : '사전 질문을 확인해주세요'
          }
          description={
            interviewee
              ? '예시 서류로 연습해요. 실제 면접에서는 내가 제출한 서류를 여기서 다시 볼 수 있어요.'
              : '면접자마다 질문을 3개까지 써둘 수 있어요. 튜토리얼에선 미리 써뒀으니 확인해주세요.'
          }
          onNext={interviewee ? () => setStep('npc') : onEnter}
        >
          <div
            key={step}
            className={styles.document}
            inert={!documents}
            hidden={step === 'npc' || step === 'practice'}
          >
            {interviewee ? (
              <ResumePeek
                isExample
                defaultExpanded={documents}
                resume={practiceResume}
                onOpenDetail={openDetail}
              />
            ) : (
              <InterviewerQuestionPeek
                defaultExpanded
                label='예시 사전 질문'
                candidates={tutorialCandidates}
                counts={counts}
                onOpen={openDetail}
              />
            )}
          </div>
        </CoachMark>
        {step === 'npc' && (
          <PracticePrompt
            kind='npc'
            anchor={anchor}
            nearby={nearby === 'npc'}
            onInteract={() => setStep('practice')}
          />
        )}
      </SpaceShell>
      {detail &&
        (interviewee ? (
          <MyResumeOverlay
            isOpen
            isExample
            resume={practiceResume}
            remainingSeconds={remaining}
            onClose={closeDetail}
          />
        ) : (
          <WrittenQuestionsOverlay
            isOpen
            candidates={tutorialCandidates}
            questionsByCandidate={customQuestions}
            remainingSeconds={remaining}
            onClose={closeDetail}
          />
        ))}
      {step === 'practice' && (
        <NpcPracticeSheet
          isOpen
          npc={practiceNpc}
          questions={practiceQuestions}
          timedPractice={{
            renderTimer: (paused) => (
              <PracticeTimer paused={paused} onFinish={onEnter} />
            ),
            endDescription: '김대리와 연습을 마치면 면접장으로 이동해요.',
            onFinish: onEnter,
          }}
          onClose={() => setStep('npc')}
        />
      )}
    </>
  );
}
