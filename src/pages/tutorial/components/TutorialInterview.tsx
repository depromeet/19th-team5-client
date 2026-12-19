import { useState } from 'react';
import { Toast } from '@/components/common/Toast';
import { SpaceShell } from '@/components/space/SpaceShell';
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
import { InterviewerPractice } from './InterviewerPractice';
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
  const [responding, setResponding] = useState<string | null>(null);
  const mic = useTutorialMic();
  const canContinueMuted = role === 'interviewer' && question === 2;
  const sit = () => setSeated(true);
  useTutorialTimer(seated ? null : 60_000, sit);
  const Practice =
    role === 'interviewee' ? IntervieweePractice : InterviewerPractice;

  return (
    <>
      <TutorialBar role={role} current={question} onSkip={onSkip} />
      <SpaceShell
        header={null}
        scene={
          <InterviewRoomScene
            participants={participants}
            isSeated={seated}
            seatAnchor={anchor}
            onNearbyChange={setNearby}
          />
        }
      >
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
                isMuted: person.isMe ? !mic.on : person.id !== responding,
                isReconnecting: false,
              }))}
            />
            <Practice
              mic={mic}
              question={question}
              onSecond={() => setQuestion(2)}
              onRespond={setResponding}
              onSkip={onSkip}
              onFinish={onFinish}
            />
          </>
        ) : (
          <>
            <Toast showsCheck className={styles.notice}>
              면접자로 연습에 참여해요
            </Toast>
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
        skipLabel={canContinueMuted ? '음소거로 계속하기' : '연습 중단'}
        onSkip={canContinueMuted ? mic.stop : onSkip}
      />
    </>
  );
}
