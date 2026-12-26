import { lazy, Suspense, useState } from 'react';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import { ScenePlaceholder } from '@/components/space/ScenePlaceholder';
import { waitingRoomStage } from '@/constants/space/stages';
import type {
  AvatarPosition,
  Movement,
} from '@/hooks/waiting-room/roomSnapshot';
import type { Participant } from '@/types/waiting-room/participant';
import { canRenderSpaceScene } from '@/utils/space/webgl';

/** three.js가 메인 번들에 섞이지 않도록 3D 장면은 대기실에 들어올 때 따로 불러온다. */
const InterviewerWaitingRoomCanvas = lazy(() =>
  import('./InterviewerWaitingRoomCanvas').then((module) => ({
    default: module.InterviewerWaitingRoomCanvas,
  })),
);

type InterviewerWaitingRoomSceneProps = {
  /** 대기실 참가자(면접관). 나는 문 안쪽에서 시작하고, 다른 면접관은 라운지에 앉아 있다. */
  participants: readonly Participant[];
  /** 내 캐릭터를 방향키로 움직일 수 있는지. 다이얼로그가 열려 있거나 카운트다운 중이면 false */
  canMove: boolean;
  /** 실시간 대기실의 참가자 위치. 이 방의 남서쪽 모서리를 원점으로 한 방 기준 좌표다. */
  positions?: Record<string, AvatarPosition>;
  /** 내 캐릭터가 움직이면 방 기준 좌표로 알린다. */
  onMove?: (movement: Movement) => void;
};

const { backgroundImage } = waitingRoomStage;

const unavailable = (
  <ScenePlaceholder
    backgroundImage={backgroundImage}
    label='3D 면접관 대기실을 표시할 수 없어요'
  />
);

/**
 * 3D 면접관 대기실. 김대리가 없어 말을 걸 상대가 없고, 방향키로 걸어 다니기만 한다.
 * 장면을 불러오는 동안, WebGL을 쓸 수 없거나 GPU 가속이 없을 때는 placeholder를 보여준다.
 * 그때도 HUD는 그대로 동작한다.
 */
export function InterviewerWaitingRoomScene({
  participants,
  canMove,
  positions,
  onMove,
}: InterviewerWaitingRoomSceneProps) {
  const [canRender] = useState(canRenderSpaceScene);

  if (!canRender) return unavailable;

  return (
    <SceneBoundary fallback={unavailable}>
      <Suspense
        fallback={
          <ScenePlaceholder
            backgroundImage={backgroundImage}
            label='3D 면접관 대기실을 불러오는 중'
          />
        }
      >
        <InterviewerWaitingRoomCanvas
          participants={participants}
          canMove={canMove}
          positions={positions}
          onMove={onMove}
        />
      </Suspense>
    </SceneBoundary>
  );
}
