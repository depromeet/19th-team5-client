import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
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
  const [confirmStop, setConfirmStop] = useState(false);
  const passIssuedAt = state?.passIssuedAt;
  useEffect(() => {
    if (typeof passIssuedAt === 'number') markTutorialEntered(passIssuedAt);
  }, [passIssuedAt]);

  const backToHub = () => {
    setConfirmStop(false);
    setStage('hub');
  };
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
          onExit={() => navigate(interviewPaths.lobbyHome, { replace: true })}
        />
      </>
    );
  }
  if (stage === 'waiting' || stage === 'interview') {
    const controls = {
      role,
      paused: confirmStop,
      onSkip: () => setConfirmStop(true),
    };
    const cancel = () => setConfirmStop(false);
    return (
      <>
        {stage === 'waiting' ? (
          <TutorialWaitingRoom
            {...controls}
            onEnter={() => setStage('toInterview')}
          />
        ) : (
          <TutorialInterview
            {...controls}
            onFinish={() => {
              setStage({ completed: role });
              navigate(interviewPaths.tutorial, {
                replace: true,
                state: { ...state, completedRole: role },
              });
            }}
          />
        )}
        <Dialog isOpen={confirmStop} closedby='closerequest' onCancel={cancel}>
          <Dialog.Header>연습을 중단할까요?</Dialog.Header>
          <Dialog.Description>
            {stage === 'interview' &&
              role === 'interviewer' &&
              '실제 면접에서 나가기를 누르면 나만 내 예약으로 돌아가요. '}
            지금 중단하면 튜토리얼 첫 화면으로 돌아가요. 현재 역할은 처음부터
            다시 연습해야 해요.
          </Dialog.Description>
          <Dialog.Footer>
            <Button variant='dark' onClick={cancel}>
              계속하기
            </Button>
            <Button variant='secondary' onClick={backToHub}>
              연습 중단
            </Button>
          </Dialog.Footer>
        </Dialog>
      </>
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
