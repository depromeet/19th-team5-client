import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { interviewPaths } from '@/constants/common/paths';
import { LobbyPage } from '@/pages/lobby/LobbyPage';
import type { InterviewRole } from '@/types/interview/interview';
import { TutorialHub } from './components/TutorialHub';
import { TutorialInterview } from './components/TutorialInterview';
import { TutorialTransition } from './components/TutorialTransition';
import { TutorialWaitingRoom } from './components/TutorialWaitingRoom';
import { markTutorialEntered } from './tutorialEntry';

type Stage =
  | 'hub'
  | 'toWaiting'
  | 'waiting'
  | 'toInterview'
  | 'interview'
  | 'complete';

export function TutorialPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [role, setRole] = useState<InterviewRole | null>('interviewee');
  const [stage, setStage] = useState<Stage>('hub');
  const passIssuedAt = state?.passIssuedAt;
  useEffect(() => {
    if (typeof passIssuedAt === 'number') markTutorialEntered(passIssuedAt);
  }, [passIssuedAt]);

  const backToHub = () => setStage('hub');
  if (stage === 'hub' || !role) {
    return (
      <>
        <LobbyPage />
        <TutorialHub
          role={role}
          onStart={() => setStage('toWaiting')}
          onExit={() => navigate(interviewPaths.lobbyHome, { replace: true })}
        />
      </>
    );
  }
  if (stage === 'waiting') {
    return (
      <TutorialWaitingRoom
        role={role}
        onSkip={backToHub}
        onEnter={() => setStage('toInterview')}
      />
    );
  }
  if (stage === 'interview') {
    return (
      <TutorialInterview
        role={role}
        onSkip={backToHub}
        onFinish={() => setStage('complete')}
      />
    );
  }

  return (
    <TutorialTransition
      role={role}
      stage={stage}
      onComplete={() => {
        if (stage === 'complete') {
          setRole(role === 'interviewee' ? 'interviewer' : null);
          backToHub();
        } else {
          setStage(stage === 'toWaiting' ? 'waiting' : 'interview');
        }
      }}
    />
  );
}
