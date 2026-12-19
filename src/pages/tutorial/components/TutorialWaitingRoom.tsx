import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Timer } from '@/components/common/Timer';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { SpaceShell } from '@/components/space/SpaceShell';
import { useNow } from '@/hooks/common/useNow';
import { customQuestions } from '@/mocks/interview-room/questions';
import { npcQuestions } from '@/mocks/waiting-room/npc';
import { InterviewerQuestionPeek } from '@/pages/waiting-room/components/InterviewerQuestionPeek';
import { InterviewerWaitingRoomScene } from '@/pages/waiting-room/components/InterviewerWaitingRoomScene';
import { MyResumeOverlay } from '@/pages/waiting-room/components/MyResumeOverlay';
import { NpcPracticeSheet } from '@/pages/waiting-room/components/NpcPracticeSheet';
import { ParticipantsPanel } from '@/pages/waiting-room/components/ParticipantsPanel';
import { ResumePeek } from '@/pages/waiting-room/components/ResumePeek';
import { RoomStatus } from '@/pages/waiting-room/components/RoomStatus';
import {
  type WaitingRoomInteractable,
  WaitingRoomScene,
} from '@/pages/waiting-room/components/WaitingRoomScene';
import type { InterviewRole } from '@/types/interview/interview';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import {
  practiceNpc,
  practiceResume,
  tutorialCandidates,
  tutorialParticipants,
} from '../tutorialData';
import * as pulse from './ActionPulse.css';
import { CoachMark } from './CoachMark';
import { PracticePrompt } from './PracticePrompt';
import { TutorialBar } from './TutorialBar';
import * as styles from './TutorialWaitingRoom.css';

type Step = 'document' | 'detail' | 'npc' | 'practice';
const counts = Object.fromEntries(
  tutorialCandidates.map(({ id }) => [id, customQuestions[id].length]),
);
const practiceQuestions = npcQuestions.slice(1, 2);

// 중단 확인창에 머문 시간만큼 마감 시각을 미룬다.
function usePracticeCountdown(seconds: number, paused: boolean) {
  const now = useNow(!paused);
  const [end, setEnd] = useState(() => now + seconds * 1000);
  useEffect(() => {
    if (!paused) return;
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      setEnd((previous) => previous + duration);
    };
  }, [paused]);
  return Math.max(0, Math.ceil((end - now) / 1000));
}

function PracticeTimer({
  paused,
  onFinish,
}: {
  paused: boolean;
  onFinish: () => void;
}) {
  const remaining = usePracticeCountdown(30, paused);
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
  paused,
  onSkip,
  onEnter,
}: {
  role: InterviewRole;
  paused: boolean;
  onSkip: () => void;
  onEnter: () => void;
}) {
  const interviewee = role === 'interviewee';
  const [step, setStep] = useState<Step>('document');
  const [expanded, setExpanded] = useState(false);
  const [anchor] = useState(createScreenAnchor);
  const [nearby, setNearby] = useState<WaitingRoomInteractable | null>(null);
  const [participants] = useState(() => tutorialParticipants(role));
  const remaining = usePracticeCountdown(
    10 * 60,
    paused || step === 'npc' || step === 'practice',
  );
  const openDetail = () => setStep('detail');
  const closeDetail = () => (interviewee ? setStep('npc') : onEnter());
  const documentGuide = interviewee
    ? '‘자세히 보기’에서 면접관이 보는 내 자기소개서와 경험을 확인해주세요.'
    : expanded
      ? '‘상세보기’에서 미리 작성해 둔 면접자별 질문을 확인해주세요.'
      : '면접자마다 질문을 3개까지 쓸 수 있어요. 미리 작성한 질문을 펼쳐보세요.';

  return (
    <>
      {step !== 'detail' && (
        <TutorialBar role={role} current={0} onSkip={onSkip} />
      )}
      <SpaceShell
        header={null}
        scene={
          interviewee ? (
            <WaitingRoomScene
              participants={participants}
              canMove={step === 'npc' && !paused}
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
        {step === 'document' && (
          <>
            <CoachMark
              open={interviewee && !expanded && !paused}
              interviewRole={role}
              placement='timer'
              step={1}
              title='남은 시간을 확인해주세요'
              description='대기실은 면접 시작 10분 전에 열려요. 상단 타이머에서 남은 시간을 확인하고 내 서류를 펼쳐보세요.'
            >
              <RoomStatus
                className={expanded ? styles.statusWithDocument : styles.status}
                title='연습 대기실'
                remainingSeconds={remaining}
              />
            </CoachMark>
            <div className={styles.document}>
              <CoachMark
                open={(!interviewee || expanded) && !paused}
                interviewRole={role}
                placement='document'
                step={interviewee ? 2 : 1}
                total={interviewee ? 3 : 1}
                title={
                  interviewee
                    ? '내 서류를 확인해주세요'
                    : '사전 질문을 확인해주세요'
                }
                description={documentGuide}
              >
                <div className={paused ? undefined : pulse.documents}>
                  {interviewee ? (
                    <ResumePeek
                      isExample
                      resume={practiceResume}
                      onExpandedChange={setExpanded}
                      onOpenDetail={openDetail}
                    />
                  ) : (
                    <InterviewerQuestionPeek
                      label='예시 사전 질문'
                      candidates={tutorialCandidates}
                      counts={counts}
                      onExpandedChange={setExpanded}
                      onOpen={openDetail}
                    />
                  )}
                </div>
              </CoachMark>
            </div>
          </>
        )}
        {step === 'npc' && (
          <PracticePrompt
            kind='npc'
            paused={paused}
            anchor={anchor}
            nearby={nearby === 'npc'}
            onInteract={() => setStep('practice')}
          />
        )}
      </SpaceShell>
      {step === 'detail' && (
        <div className={`${styles.detail} ${pulse.detail}`}>
          {interviewee ? (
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
              closeAction={
                <Button
                  variant='dark'
                  className={pulse.action}
                  onClick={closeDetail}
                >
                  확인하고 면접장으로 이동
                </Button>
              }
              onClose={closeDetail}
            />
          )}
        </div>
      )}
      {step === 'practice' && (
        <NpcPracticeSheet
          isOpen
          npc={practiceNpc}
          questions={practiceQuestions}
          timedPractice={{
            paused,
            startClassName: pulse.action,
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
