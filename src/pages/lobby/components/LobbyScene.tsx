import {
  lazy,
  memo,
  Suspense,
  useEffect,
  useEffectEvent,
  useState,
} from 'react';
import { SceneBoundary } from '@/components/space/SceneBoundary';
import { ScenePlaceholder } from '@/components/space/ScenePlaceholder';
import type { LobbyConnection } from '@/hooks/lobby/lobbyConnection';
import type { CharacterKind } from '@/types/space/character';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { canRenderSpaceScene } from '@/utils/space/webgl';
import * as styles from '../LobbyPage.css';

export type LobbyInteractable = 'kiosk' | 'practice' | 'powder' | 'fallback';
export type LobbyLocation =
  | 'practiceDoor'
  | 'entrance'
  | 'powder'
  | 'powderDoor';

/** three.js가 메인 번들에 섞이지 않도록 3D 장면은 로비에 들어올 때 따로 불러온다. */
const LobbyCanvas = lazy(() =>
  import('./LobbyCanvas').then((module) => ({
    default: module.LobbyCanvas,
  })),
);

export type LobbySceneProps = {
  location: LobbyLocation;
  /** 다른 회원 아바타를 받을 로비 연결. 비회원·파우더룸에서는 null */
  connection: LobbyConnection | null;
  doorAnchor: ScreenAnchor;
  practiceAnchor: ScreenAnchor;
  playerAnchor: ScreenAnchor;
  /** 회원 정보와 예약을 처음 확인하는 동안에는 공간만 그린다. */
  playerKind: CharacterKind | null;
  /** 내 캐릭터를 방향키로 움직일 수 있는지. 질문지·다이얼로그가 열려 있으면 false */
  canMove: boolean;
  /** 내 아바타가 상호작용 범위에 들어오거나 나갈 때 알린다. */
  onNearbyChange: (target: LobbyInteractable, near: boolean) => void;
  /**
   * 3D 씬이 키오스크 위 화면 좌표를 알리는 곳. HUD가 키오스크 사용 안내를 그 위에 띄운다.
   * 3D를 쓸 수 없으면 좌표를 알리지 않으므로 안내는 기본 위치에 남는다.
   */
  kioskAnchor: ScreenAnchor;
};

/**
 * 3D 로비. 나는 로비 입구에서 시작해, 키오스크와 양쪽 통로에 접근하면 상호작용 대상을 알린다.
 * 장면을 불러오는 동안에는 placeholder를 보여주고, 입구에 서 있으니 키오스크는 아직 멀다.
 */
export const LobbyScene = memo(function LobbyScene(props: LobbySceneProps) {
  const [canRender] = useState(canRenderSpaceScene);
  const unavailable = (
    <UnavailableLobby onNearbyChange={props.onNearbyChange} />
  );

  if (!canRender) return unavailable;

  return (
    <SceneBoundary
      key={props.location === 'powder' ? 'powder' : 'lobby'}
      fallback={unavailable}
    >
      <Suspense fallback={<ScenePlaceholder label='3D 로비를 불러오는 중' />}>
        <LobbyCanvas {...props} />
      </Suspense>
    </SceneBoundary>
  );
});

/**
 * WebGL을 쓸 수 없거나 GPU 가속이 없을 때, 또는 GLB를 불러오지 못했을 때의 로비.
 * 걸어갈 수 없으니 키오스크 앞에 서 있는 것으로 두어, HUD의 안내로 바로 예약할 수 있게 한다.
 */
function UnavailableLobby({
  onNearbyChange,
}: Pick<LobbySceneProps, 'onNearbyChange'>) {
  const notifyNearby = useEffectEvent(onNearbyChange);

  useEffect(() => {
    notifyNearby('fallback', true);
    return () => notifyNearby('fallback', false);
  }, []);

  return (
    <p className={styles.sceneError}>
      3D 로비를 표시할 수 없어요. 면접방 예약은 계속 이용할 수 있어요.
    </p>
  );
}
