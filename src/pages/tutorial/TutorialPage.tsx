import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router';
import { interviewPaths } from '@/constants/common/paths';
import { useSignupProgress } from '@/hooks/signup/useSignupProgress';
import { useAuthStore } from '@/stores/authStore';
import type { InterviewRole } from '@/types/interview/interview';
import { TutorialHub } from './components/TutorialHub';
import { TutorialInterview } from './components/TutorialInterview';
import { TutorialTransition } from './components/TutorialTransition';
import { TutorialWaitingRoom } from './components/TutorialWaitingRoom';
import {
  markTutorialEntered,
  readCompletedRole,
  saveCompletedRole,
  type TutorialOwner,
} from './tutorialEntry';

export type TutorialStage =
  | 'hub'
  | 'toWaiting'
  | 'waiting'
  | 'toInterview'
  | 'interview'
  | { completed: InterviewRole };

export function TutorialPage() {
  const email = useAuthStore((state) => state.email);
  const signup = useSignupProgress(email);
  if (email && signup.isPending) return null;
  const owner = email ? signup.data?.pass?.issuedAt : 'guest';
  return <Tutorial key={owner ?? email} owner={owner} />;
}

function Tutorial({ owner }: { owner: TutorialOwner }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { stage, setStage, requestLobbyTour } = useOutletContext<{
    stage: TutorialStage;
    setStage: (stage: TutorialStage) => void;
    requestLobbyTour: () => void;
  }>();
  const [completed, setCompleted] = useState(() => readCompletedRole(owner));
  function updateProgress(role: InterviewRole | null) {
    saveCompletedRole(role, owner);
    setCompleted(role);
  }
  const role: InterviewRole | null =
    completed === 'interviewer'
      ? null
      : completed === 'interviewee'
        ? 'interviewer'
        : 'interviewee';
  const passIssuedAt = state?.passIssuedAt;
  useEffect(() => {
    if (typeof owner === 'number' && passIssuedAt === owner)
      markTutorialEntered(owner);
  }, [passIssuedAt, owner]);

  const backToHub = () => setStage('hub');
  if (typeof stage === 'object') {
    return (
      <TutorialTransition
        role={stage.completed}
        stage='complete'
        onComplete={backToHub}
      />
    );
  }
  if (stage === 'hub' || !role) {
    return (
      <TutorialHub
        role={role}
        fromPracticeRoom={state?.fromPracticeRoom === true}
        onRestart={() => updateProgress(null)}
        onStart={() => setStage('toWaiting')}
        onExit={() => {
          if (!state?.fromPracticeRoom) requestLobbyTour();
          navigate(interviewPaths.lobbyHome, {
            replace: true,
            state: state?.fromPracticeRoom ? { fromPracticeRoom: true } : null,
          });
        }}
      />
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
        onFinish={() => {
          updateProgress(role);
          setStage({ completed: role });
        }}
      />
    );
  }

  return (
    <TutorialTransition
      role={role}
      stage={stage}
      onComplete={() => {
        setStage(stage === 'toWaiting' ? 'waiting' : 'interview');
      }}
    />
  );
}
