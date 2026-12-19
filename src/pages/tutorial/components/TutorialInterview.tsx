import { useState } from 'react';
import { Toast } from '@/components/common/Toast';
import { SpaceShell } from '@/components/space/SpaceShell';
import { myAvatar } from '@/mocks/waiting-room/participants';
import {
  type InterviewRoomInteractable,
  InterviewRoomScene,
} from '@/pages/interview-room/components/InterviewRoomScene';
import { LiveParticipantsPanel } from '@/pages/waiting-room/components/LiveParticipantsPanel';
import { MicPermissionDialog } from '@/pages/waiting-room/components/MicPermissionDialog';
import type { InterviewRole } from '@/types/interview/interview';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import { tutorialParticipants } from '../tutorialData';
import { useTutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { IntervieweePractice } from './IntervieweePractice';
import {
  InterviewerPractice,
  type InterviewerStep,
} from './InterviewerPractice';
import { PracticeDock } from './PracticeDock';
import { PracticePrompt } from './PracticePrompt';
import { TutorialBar } from './TutorialBar';
import * as styles from './TutorialInterview.css';

export function TutorialInterview({
  role,
  onSkip,
  onFinish,
}: {
  role: InterviewRole;
  onSkip: () => void;
  onFinish: () => void;
}) {
  const [seated, setSeated] = useState(role === 'interviewer');
  const [nearby, setNearby] = useState<InterviewRoomInteractable | null>(null);
  const [anchor] = useState(createScreenAnchor);
  const [participants] = useState(() => tutorialParticipants(role));
  const [question, setQuestion] = useState<1 | 2>(1);
  const [interviewerStep, setInterviewerStep] =
    useState<InterviewerStep>('choose');
  const [responding, setResponding] = useState<string | null>(null);
  const speaker =
    role === 'interviewee'
      ? participants.find((person) => person.role === 'interviewer')?.id
      : responding;
  const mic = useTutorialMic();
  const canContinueMuted = role === 'interviewer' && question === 2;
  const sit = () => setSeated(true);
  useTutorialTimer(seated ? null : 60_000, sit);
  const Practice =
    role === 'interviewee' ? IntervieweePractice : InterviewerPractice;

  return (
    <>
      <TutorialBar
        role={role}
        current={interviewerStep === 'end' ? 3 : question}
        onSkip={onSkip}
      />
      <SpaceShell
        header={null}
        scene={
          <div
            className={
              role === 'interviewer' ? styles.interviewerScene : styles.scene
            }
          >
            <InterviewRoomScene
              participants={participants}
              isSeated={seated}
              waitForProximity
              canMove={!mic.failure}
              seatAnchor={anchor}
              onNearbyChange={setNearby}
            />
          </div>
        }
      >
        {role === 'interviewer' &&
          question === 2 &&
          interviewerStep !== 'end' && (
            <Toast className={styles.notice} role='status' showsCheck>
              이번엔 직접 질문해보세요
            </Toast>
          )}
        {seated ? (
          <>
            <LiveParticipantsPanel
              className={
                role === 'interviewer'
                  ? styles.interviewerParticipants
                  : styles.participants
              }
              capacity={participants.length}
              participants={participants.map((person) => ({
                ...person,
                avatar: myAvatar,
                isMuted: person.isMe ? !mic.on : person.id !== speaker,
                isReconnecting: false,
              }))}
            />
            <Practice
              key={role === 'interviewee' ? question : role}
              paused={!!mic.failure}
              mic={mic}
              question={question}
              step={interviewerStep}
              setStep={setInterviewerStep}
              onSecond={() => setQuestion(2)}
              onRespond={setResponding}
              onSkip={onSkip}
              onFinish={onFinish}
            />
          </>
        ) : (
          <>
            <Toast className={styles.notice} role='status' showsCheck>
              면접자로 연습에 참여해요
            </Toast>
            <div className={styles.seatDock} inert>
              <PracticeDock mic={mic} question={1} preview disabled />
            </div>
            <PracticePrompt
              anchor={anchor}
              nearby={nearby === 'seat'}
              onInteract={sit}
              kind='seat'
            />
          </>
        )}
      </SpaceShell>
      <MicPermissionDialog
        isOpen={!!mic.failure}
        reason={mic.failure}
        isChecking={mic.busy}
        onRetry={mic.retry}
        skipLabel={canContinueMuted ? '음소거로 계속하기' : '건너뛰기'}
        onSkip={canContinueMuted ? mic.stop : onSkip}
      />
    </>
  );
}
