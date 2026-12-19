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
  | { completed: InterviewRole };

export function TutorialPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  // 새로고침해도 완료한 역할이 유지되도록 현재 방문 기록에만 남긴다.
  const completed = state?.completedRole;
  const role: InterviewRole | null =
    completed === 'interviewer'
      ? null
      : completed === 'interviewee'
        ? 'interviewer'
        : 'interviewee';
  const [stage, setStage] = useState<Stage>('hub');
  const passIssuedAt = state?.passIssuedAt;
  useEffect(() => {
    if (typeof passIssuedAt === 'number') markTutorialEntered(passIssuedAt);
  }, [passIssuedAt]);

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
      <>
        <LobbyPage />
        <TutorialHub
          role={role}
          onStart={() => setStage('toWaiting')}
          onExit={() =>
            navigate(interviewPaths.lobbyHome, {
              replace: true,
              state: { lobbyTutorial: true },
            })
          }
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
        onFinish={() => {
          setStage({ completed: role });
          navigate(interviewPaths.tutorial, {
            replace: true,
            state: { ...state, completedRole: role },
          });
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
