import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router';
import { interviewPaths } from '@/constants/common/paths';
import { useSignupProgress } from '@/hooks/signup/useSignupProgress';
import { useAuthStore } from '@/stores/authStore';
import type { InterviewRole } from '@/types/interview/interview';
import { TutorialHub } from './components/TutorialHub';
import { TutorialInterview } from './components/TutorialInterview';
import { TutorialSkipDialog } from './components/TutorialSkipDialog';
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

  const [confirmSkip, setConfirmSkip] = useState(false);
  const backToHub = () => {
    setConfirmSkip(false);
    setStage('hub');
  };
  function exit() {
    if (!state?.fromPracticeRoom) requestLobbyTour();
    navigate(interviewPaths.lobbyHome, {
      replace: true,
      state: state?.fromPracticeRoom ? { fromPracticeRoom: true } : null,
    });
  }
  // 진행 바의 건너뛰기는 연습 화면 위에 확인 창을 띄우고, 계속하면 하던 단계로 돌아간다.
  const skipDialog = (
    <TutorialSkipDialog
      isOpen={confirmSkip}
      onContinue={() => setConfirmSkip(false)}
      onSkip={exit}
    />
  );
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
        onStart={() => setStage('toWaiting')}
        // 모두 마친 뒤 로비로 나가면 다음 연습장 입장은 처음부터 시작한다.
        onComplete={() => {
          saveCompletedRole(null, owner);
          exit();
        }}
        onExit={exit}
      />
    );
  }
  if (stage === 'waiting') {
    return (
      <>
        <TutorialWaitingRoom
          role={role}
          paused={confirmSkip}
          onSkip={() => setConfirmSkip(true)}
          onEnter={() => setStage('toInterview')}
        />
        {skipDialog}
      </>
    );
  }
  if (stage === 'interview') {
    return (
      <>
        <TutorialInterview
          role={role}
          paused={confirmSkip}
          onSkip={() => setConfirmSkip(true)}
          onQuit={backToHub}
          onFinish={() => {
            updateProgress(role);
            setStage({ completed: role });
          }}
        />
        {skipDialog}
      </>
    );
  }

  return (
    <>
      <TutorialTransition
        role={role}
        stage={stage}
        onComplete={() => {
          setStage(stage === 'toWaiting' ? 'waiting' : 'interview');
        }}
      />
      {skipDialog}
    </>
  );
}
