import { useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import type { Group, Vector3Tuple } from 'three';
import { Character } from '@/components/space/Character';
import { FollowCamera } from '@/components/space/FollowCamera';
import { LobbyStage } from '@/components/space/LobbyStage';
import { PlayerCharacter } from '@/components/space/PlayerCharacter';
import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import { StageModel } from '@/components/space/StageModel';
import {
  characterHeight,
  characterRadius,
} from '@/constants/space/characterModels';
import { lobbyStage, powderStage } from '@/constants/space/stages';
import { useProximity } from '@/hooks/space/useProximity';
import { useScreenAnchorTracking } from '@/hooks/space/useScreenAnchorTracking';
import { useWalkGrid } from '@/hooks/space/useWalkGrid';
import { color } from '@/styles/token';
import type { CameraAngle } from '@/types/space/camera';
import {
  headingForward,
  orbitOffset,
  standingPlacement,
  toThreePosition,
  yawToward,
} from '@/utils/space/coordinates';
import type { LobbySceneProps } from './LobbyScene';

const { entrance, kiosk, powderDoor, practiceDoor } = lobbyStage;
const { screen, visitorSpot } = kiosk;

/** 나는 로비 입구에서 리셉션 데스크의 키오스크 쪽(북쪽)을 보고 시작한다. */
const starts = {
  entrance: standingPlacement(entrance, yawToward(entrance, screen)),
  practiceDoor: standingPlacement(practiceDoor, 0),
  powderDoor: standingPlacement(powderDoor, 0),
  powder: standingPlacement(powderStage.entrance, Math.PI),
};

/**
 * 내 캐릭터를 따라가는 카메라 각도. 입구가 있는 남쪽 위에서 리셉션 데스크가 있는 북쪽을 본다.
 * 디자이너 웹 시뮬레이션도 로비에서는 북쪽을 본다.
 */
const cameraAngle: CameraAngle = { heading: 180, pitch: 45, distance: 10 };
const cameraLookHeight = 1;
const cameraOffset = orbitOffset(cameraAngle);

/** 위쪽 방향키가 가리킬 바닥 방향. 카메라가 바라보는 방향과 같다. */
const viewForward = headingForward(cameraAngle.heading);

/** 처음 그릴 때의 카메라. 따라가는 카메라와 같은 자리에서 시작해 첫 화면이 튀지 않는다. */
function initialCamera(location: LobbySceneProps['location']): SpaceCamera {
  const [x, , z] = starts[location].position;
  const target: Vector3Tuple = [x, cameraLookHeight, z];
  const position: Vector3Tuple = [
    x + cameraOffset[0],
    cameraLookHeight + cameraOffset[1],
    z + cameraOffset[2],
  ];
  return { position, target, fov: 50 };
}

/**
 * 키오스크를 쓸 수 있는 거리(m). 가운데 키오스크 앞 자리에서 잰다.
 */
const kioskRange = { enter: 2.2, exit: 2.5 };
const kioskPoint = (() => {
  const [x, , z] = toThreePosition(visitorSpot);
  return [x, z] as const;
})();

/** 가운데 키오스크 위, 그 앞에 선 내 머리와 같은 높이. HUD의 키오스크 안내를 이 점 위에 띄운다. */
const kioskPromptPoint = toThreePosition({ ...screen, z: characterHeight });

const practicePromptPoint = toThreePosition({
  ...practiceDoor,
  z: characterHeight,
});
const doorPromptPoint = toThreePosition({ ...powderDoor, z: characterHeight });

/** 3D 로비 캔버스. 씬 안에서만 쓸 수 있는 훅(걷기 격자·거리 판정)은 LobbyWorld가 맡는다. */
export function LobbyCanvas(props: LobbySceneProps) {
  const [camera] = useState(() => initialCamera(props.location));
  return (
    <SpaceCanvas camera={camera} background={color.neutral[100]}>
      <LobbyWorld {...props} />
    </SpaceCanvas>
  );
}

/**
 * 3D 로비 장면. 나는 로비 입구에서 시작해 방향키로 로비를 걸어 다니고,
 * 리셉션 데스크의 예약 키오스크 앞에 가까이 가면 면접을 예약할 수 있다.
 */
function LobbyWorld({
  playerKind,
  playerAnchor,
  canMove,
  location,
  doorAnchor,
  practiceAnchor,
  onNearbyChange,
  kioskAnchor,
}: LobbySceneProps) {
  const myBody = useRef<Group>(null);
  const powder = location === 'powder';
  const stage = powder ? powderStage : lobbyStage;
  const walkGrid = useWalkGrid(stage.walkGrid, characterRadius);

  // 가만히 있을 때는 로비 NPC 대기 동작만 초당 24번 그린다.
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (
      powder ||
      !canMove ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const timer = window.setInterval(() => invalidate(), 1000 / 24);
    return () => window.clearInterval(timer);
  }, [canMove, powder, invalidate]);

  // 거리와 안내 위치는 캐릭터·카메라가 움직인 뒤에 계산하도록, 자식보다 나중에 등록되는 이 컴포넌트에서 부른다.
  useProximity({
    target: myBody,
    point: kioskPoint,
    ...kioskRange,
    onChange: (near) => onNearbyChange('kiosk', !powder && near),
  });
  useProximity({
    target: myBody,
    point: [powderDoor.x, -powderDoor.y],
    enter: 2.1,
    exit: 2.4,
    onChange: (near) => onNearbyChange('powder', !powder && near),
  });
  useProximity({
    target: myBody,
    point: [practiceDoor.x, -practiceDoor.y],
    enter: 2.1,
    exit: 2.4,
    onChange: (near) => onNearbyChange('practice', !powder && near),
  });
  useScreenAnchorTracking(playerAnchor, () => {
    const body = myBody.current;
    if (!body || powder) return null;
    const { x, y, z } = body.position;
    // 45도 시점에서 보이는 머리끝을 모델별로 보정한다. 묶은 머리는 방향에 따라 높이가 달라진다.
    const facing = Math.cos(body.rotation.y);
    let offset = 0.17 + 0.01 * facing;
    if (playerKind === 'interviewee-female')
      offset = 0.13 + facing * (facing > 0 ? 0.26 : 0.14);
    if (playerKind === 'interviewer-male')
      offset = 0.11 + 0.02 * Math.abs(facing);
    if (playerKind === 'interviewer-female')
      offset = 0.07 + 0.1 * Math.max(0, -facing);
    return [x, y + characterHeight + offset, z];
  });
  useScreenAnchorTracking(kioskAnchor, kioskPromptPoint);
  useScreenAnchorTracking(doorAnchor, doorPromptPoint);
  useScreenAnchorTracking(practiceAnchor, practicePromptPoint);

  return (
    <>
      {powder ? (
        <>
          <StageLighting center={[0, 0, 0]} reach={7} />
          <StageModel url={powderStage.url} />
        </>
      ) : (
        <>
          <LobbyStage />
          <Character
            kind='bitnari'
            placement={standingPlacement(lobbyStage.bitnari, 0.35)}
          />
          <Character
            kind='hamster'
            placement={standingPlacement(lobbyStage.hamster, -0.45)}
          />
        </>
      )}
      {playerKind && (
        <Suspense fallback={null}>
          <PlayerCharacter
            kind={playerKind}
            start={starts[location]}
            walkGrid={walkGrid}
            forward={viewForward}
            enabled={canMove}
            bodyRef={myBody}
          />
        </Suspense>
      )}
      <FollowCamera
        target={myBody}
        angle={cameraAngle}
        lookHeight={cameraLookHeight}
      />
    </>
  );
}
