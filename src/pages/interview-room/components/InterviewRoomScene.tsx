import { lazy, Suspense, useEffect, useEffectEvent, useState } from 'react';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import { ScenePlaceholder } from '@/components/space/ScenePlaceholder';
import type { InterviewRoomParticipant } from '@/types/interview-room/participant';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { canRenderSpaceScene } from '@/utils/space/webgl';

export type InterviewRoomInteractable = 'seat';

/** three.js가 메인 번들에 섞이지 않도록 3D 장면은 면접방에 들어올 때 따로 불러온다. */
const InterviewRoomCanvas = lazy(() =>
  import('./InterviewRoomCanvas').then((module) => ({
    default: module.InterviewRoomCanvas,
  })),
);

type InterviewRoomSceneProps = {
  /** 면접방 사람들. 다른 사람은 역할별 자리에 앉아 있다. */
  participants: readonly InterviewRoomParticipant[];
  /** 내 아바타가 자리에 앉았는지. 앉으면 3인칭에서 1인칭 시점으로 바뀐다. 면접관은 처음부터 앉아 있다. */
  isSeated: boolean;
  canMove?: boolean;
  onReady?: () => void;
  /** 내 아바타가 상호작용 범위에 들어오거나 나갈 때 알린다. */
  onNearbyChange: (target: InterviewRoomInteractable | null) => void;
  /**
   * 3D 씬이 내 자리 위 화면 좌표를 알리는 곳. HUD가 앉기 안내를 그 위에 띄운다.
   * 3D를 쓸 수 없으면 좌표를 알리지 않으므로 안내는 기본 위치에 남는다.
   */
  seatAnchor: ScreenAnchor;
};

function UnavailableRoom({
  isSeated,
  onNearbyChange,
  onReady,
}: Pick<InterviewRoomSceneProps, 'isSeated' | 'onNearbyChange' | 'onReady'>) {
  const notifyNearby = useEffectEvent(onNearbyChange);
  useEffect(() => {
    onReady?.();
    notifyNearby(isSeated ? null : 'seat');
  }, [isSeated, onReady]);
  return <ScenePlaceholder label='3D 면접장을 표시할 수 없어요' />;
}

/**
 * 3D 면접장. 면접관은 자기 자리에 앉은 1인칭으로, 면접자는 문 앞 스폰 자리에 선 3인칭으로 시작한다.
 * 면접자가 방향키로 걸어 내 자리 가까이 가면 'seat'을 알리고, 앉으면 1인칭으로 바뀐다.
 * 첫 거리 판정을 기다린다. 씬을 표시할 수 없을 때는 바로 앉을 수 있다.
 */
export function InterviewRoomScene({
  participants,
  isSeated,
  canMove,
  onReady,
  onNearbyChange,
  seatAnchor,
}: InterviewRoomSceneProps) {
  const [canRender] = useState(canRenderSpaceScene);
  const unavailable = (
    <UnavailableRoom
      onReady={onReady}
      isSeated={isSeated}
      onNearbyChange={onNearbyChange}
    />
  );
  if (!canRender) return unavailable;

  return (
    <SceneBoundary fallback={unavailable}>
      <Suspense fallback={null}>
        <InterviewRoomCanvas
          participants={participants}
          onReady={onReady}
          isSeated={isSeated}
          canMove={canMove}
          onNearSeatChange={(isNear) => onNearbyChange(isNear ? 'seat' : null)}
          seatAnchor={seatAnchor}
        />
      </Suspense>
    </SceneBoundary>
  );
}
