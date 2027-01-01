import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import type { Group, Vector3Tuple } from 'three';
import { Character } from '@/components/space/Character';
import { FollowCamera } from '@/components/space/FollowCamera';
import { LobbyStage } from '@/components/space/LobbyStage';
import { PlayerCharacter } from '@/components/space/PlayerCharacter';
import { ScreenAnchored } from '@/components/space/ScreenAnchored';
import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import { StageModel } from '@/components/space/StageModel';
import {
  characterHeight,
  characterRadius,
} from '@/constants/space/characterModels';
import { lobbyStage, powderStage } from '@/constants/space/stages';
import {
  type LobbyMember,
  useLobbyAvatars,
} from '@/hooks/lobby/useLobbyAvatars';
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
import { isWalkable } from '@/utils/space/walkGrid';
import * as styles from '../LobbyPage.css';
import type { LobbySceneProps } from './LobbyScene';
import { headPosition, RemoteCharacter } from './RemoteCharacter';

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
  const [others, setOthers] = useState<LobbyMember[]>([]);
  return (
    <>
      <SpaceCanvas camera={camera} background={color.neutral[100]}>
        <LobbyWorld {...props} others={others} setOthers={setOthers} />
      </SpaceCanvas>
      {others.map(({ participantId, nickname, anchor }) => (
        <ScreenAnchored
          key={participantId}
          anchor={anchor}
          fallbackClassName={styles.hiddenDoor}
        >
          <span className={styles.nameplate}>{nickname}</span>
        </ScreenAnchored>
      ))}
    </>
  );
}

/**
 * 3D 로비 장면. 나는 로비 입구에서 시작해 방향키로 로비를 걸어 다니고,
 * 리셉션 데스크의 예약 키오스크 앞에 가까이 가면 면접을 예약할 수 있다.
 */
function LobbyWorld({
  others,
  setOthers,
  connection,
  playerKind,
  playerAnchor,
  canMove,
  location,
  doorAnchor,
  practiceAnchor,
  onNearbyChange,
  kioskAnchor,
}: LobbySceneProps & {
  others: LobbyMember[];
  setOthers: (members: LobbyMember[]) => void;
}) {
  const myBody = useRef<Group>(null);
  const powder = location === 'powder';
  const stage = powder ? powderStage : lobbyStage;
  const walkGrid = useWalkGrid(stage.walkGrid, characterRadius);

  const invalidate = useThree((state) => state.invalidate);
  const [start, setStart] = useState(starts[location]);
  const entered = useLobbyAvatars(
    connection,
    invalidate,
    setOthers,
    (members) => {
      // 입구에 이미 서 있는 회원과 겹치지 않게 한다. 접속 전에 걸어간 경우에는 위치를 유지한다.
      const here = myBody.current?.position;
      if (
        location !== 'entrance' ||
        (here && (here.x !== entrance.x || here.z !== -entrance.y))
      )
        return;
      for (const y of [entrance.y, entrance.y - 1.5]) {
        for (const offset of [0, 1.8, -1.8, 3.6, -3.6]) {
          const x = entrance.x + offset;
          if (!isWalkable(walkGrid, x, y)) continue;
          if (
            members.some(
              ({ target }) =>
                target && Math.hypot(target.x - x, target.z + y) < 1.2,
            )
          )
            continue;
          const spot = { x, y };
          setStart(standingPlacement(spot, yawToward(spot, screen)));
          return;
        }
      }
    },
  );
  const lastMove = useRef({
    generation: -1,
    time: -Infinity,
    x: NaN,
    z: NaN,
    yawRad: NaN,
  });
  useFrame(({ clock }) => {
    const body = myBody.current;
    if (!body || connection?.getState() !== 'joined') return;
    const generation = connection.getGeneration();
    // 입장 위치를 고친 화면이 그려지기 전에는 보내지 않는다.
    if (entered !== generation) return;
    const { x, z } = body.position;
    const yawRad = Math.atan2(
      Math.sin(body.rotation.y),
      Math.cos(body.rotation.y),
    );
    const last = lastMove.current;
    // 다시 입장하면 움직이지 않았어도 현재 위치를 다시 알린다.
    if (last.generation === generation) {
      if (last.x === x && last.z === z && last.yawRad === yawRad) return;
      // 마지막 회전 직후 렌더링이 멈춰도 전송 간격이 지나면 최종 방향을 보낸다.
      if (clock.elapsedTime - last.time < 0.1) {
        invalidate();
        return;
      }
    }
    if (!connection.send('space.move', { x, z, yawRad, pose: 'STAND' })) return;
    lastMove.current = { generation, time: clock.elapsedTime, x, z, yawRad };
  });

  // 가만히 있을 때는 로비 NPC 대기 동작만 초당 24번 그린다.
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
    return headPosition(body, playerKind);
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
            key={start.position.join()}
            kind={playerKind}
            start={start}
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
      {connection &&
        others.map((member) => (
          <Suspense key={member.participantId} fallback={null}>
            <RemoteCharacter member={member} />
          </Suspense>
        ))}
    </>
  );
}
