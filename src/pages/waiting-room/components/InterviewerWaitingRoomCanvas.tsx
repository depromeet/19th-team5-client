import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Vector3Tuple } from 'three';
import { Character } from '@/components/space/Character';
import { FollowCamera } from '@/components/space/FollowCamera';
import { PlayerCharacter } from '@/components/space/PlayerCharacter';
import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import { StageModel } from '@/components/space/StageModel';
import {
  characterKinds,
  characterRadius,
} from '@/constants/space/characterModels';
import { intWait01Stage } from '@/constants/space/stages';
import { useWalkGrid } from '@/hooks/space/useWalkGrid';
import type {
  AvatarPosition,
  Movement,
} from '@/hooks/waiting-room/roomSnapshot';
import { color } from '@/styles/token';
import type { CameraAngle } from '@/types/space/camera';
import type { Placement } from '@/types/space/stage';
import type { Participant } from '@/types/waiting-room/participant';
import {
  headingForward,
  orbitOffset,
  sittingPlacement,
  standingPlacement,
  toThreePosition,
  toThreeYaw,
} from '@/utils/space/coordinates';

const stage = intWait01Stage;

/**
 * 다른 면접관이 앉는 순서. 얼굴이 카메라 쪽을 향하는 소파 가운데부터 채우고,
 * 그다음은 붙어 앉지 않도록 안락의자를 쓴다.
 */
const seatOrder = [
  'Seat_IwSofa_1',
  'Seat_IwArm_1',
  'Seat_IwArm_0',
  'Seat_IwSofa_0',
  'Seat_IwSofa_2',
] as const satisfies readonly (keyof typeof stage.seats)[];

/** 나는 북서쪽 문 안쪽에서 방 안쪽(남쪽)을 보고 시작한다. */
const myStart = standingPlacement(stage.spawn, toThreeYaw(stage.spawn.rotz));

/**
 * 내 캐릭터를 따라가는 카메라 각도. 북쪽 위에서 방 안쪽(남쪽)을 본다.
 * 동쪽이나 서쪽에서 보면 그쪽 벽을 걷어 내야 해서, 서쪽 벽의 TV나 동쪽 벽의 탕비 공간이 사라진다.
 */
const cameraAngle: CameraAngle = { heading: 0, pitch: 45, distance: 9.2 };
const cameraLookHeight = 1;
const cameraOffset = orbitOffset(cameraAngle);

/** 위쪽 방향키가 가리킬 바닥 방향. 카메라가 바라보는 방향과 같다. */
const viewForward = headingForward(cameraAngle.heading);

/** 처음 그릴 때의 카메라. 따라가는 카메라와 같은 자리에서 시작해 첫 화면이 튀지 않는다. */
const initialCamera: SpaceCamera = (() => {
  const [x, , z] = myStart.position;
  const target: Vector3Tuple = [x, cameraLookHeight, z];
  const position: Vector3Tuple = [
    x + cameraOffset[0],
    cameraLookHeight + cameraOffset[1],
    z + cameraOffset[2],
  ];
  return { position, target, fov: 50 };
})();

/** 카메라가 북쪽에서 보므로, 그쪽 유리 칸막이를 걷어 내야 캐릭터가 가려지지 않는다. */
const cutaway = { area: stage.area, edges: ['north'] } as const;

const roomCenter = toThreePosition({
  x: stage.area.x + stage.area.width / 2,
  y: stage.area.y + stage.area.depth / 2,
});

/**
 * 방 기준 좌표의 원점(방의 남서쪽 모서리, three.js 좌표).
 * 실시간 서버는 x·z가 −100~100인 위치만 받는데 이 방은 월드 x 112~123.5에 있어서,
 * 위치를 주고받을 때는 이 원점을 뺀 방 기준 좌표를 쓴다.
 */
const [originX, , originZ] = toThreePosition({
  x: stage.area.x,
  y: stage.area.y,
});

/** 서버가 알려 준 방 기준 위치를 이 방의 three.js 배치로 바꾼다. */
function placementFrom(position: AvatarPosition): Placement {
  return {
    position: [position.x + originX, myStart.position[1], position.z + originZ],
    yaw: position.yawRad,
  };
}

type InterviewerWaitingRoomCanvasProps = {
  participants: readonly Participant[];
  /** 내 캐릭터를 움직일 수 있는지. 다이얼로그가 열려 있거나 카운트다운 중이면 false */
  canMove: boolean;
  /** 참가자 위치(방 기준 좌표) */
  positions?: Record<string, AvatarPosition>;
  /** 내 캐릭터의 위치를 방 기준 좌표로 알릴 곳 */
  onMove?: (movement: Movement) => void;
};

/** 3D 면접관 대기실 캔버스. 씬 안에서만 쓸 수 있는 훅(걷기 격자·프레임)은 InterviewerWaitingRoomWorld가 맡는다. */
export function InterviewerWaitingRoomCanvas(
  props: InterviewerWaitingRoomCanvasProps,
) {
  return (
    <SpaceCanvas camera={initialCamera} background={color.neutral[100]}>
      <InterviewerWaitingRoomWorld {...props} />
    </SpaceCanvas>
  );
}

/**
 * 3D 면접관 대기실 장면. 다른 면접관은 정해진 순서대로 라운지에 앉아 있고,
 * 나는 방향키로 걸어 다닌다. 김대리가 없어 말을 걸 상대는 없다.
 */
function InterviewerWaitingRoomWorld({
  participants,
  canMove,
  positions,
  onMove,
}: InterviewerWaitingRoomCanvasProps) {
  const myBody = useRef<Group>(null);
  const lastMove = useRef({ time: -Infinity, x: NaN, z: NaN, yawRad: NaN });
  // 캐릭터가 움직인 뒤에 위치를 읽도록, 자식보다 나중에 등록되는 이 컴포넌트에서 부른다.
  useFrame(({ clock }) => {
    const body = myBody.current;
    if (!body || !onMove || clock.elapsedTime - lastMove.current.time < 0.1)
      return;
    const { x, z } = body.position;
    const yawRad = Math.atan2(
      Math.sin(body.rotation.y),
      Math.cos(body.rotation.y),
    );
    const last = lastMove.current;
    if (last.x === x && last.z === z && last.yawRad === yawRad) return;
    lastMove.current = { time: clock.elapsedTime, x, z, yawRad };
    onMove({ x: x - originX, z: z - originZ, yawRad, pose: 'STAND' });
  });
  const walkGrid = useWalkGrid(stage.walkGrid, characterRadius);
  const me = participants.find((participant) => participant.isMe);
  const others = participants
    .filter((participant) => !participant.isMe)
    .slice(0, seatOrder.length);
  const myPosition = me && positions?.[me.id];

  return (
    <>
      <StageLighting center={roomCenter} reach={8} />
      <StageModel url={stage.url} cutaway={cutaway} />
      {others.map((participant, index) => {
        const position = positions?.[participant.id];
        return (
          <Character
            key={participant.id}
            kind={characterKinds[participant.role][participant.avatar]}
            placement={
              position
                ? placementFrom(position)
                : sittingPlacement(stage.seats[seatOrder[index]])
            }
            pose={position?.pose === 'STAND' ? 'stand' : 'sit'}
          />
        );
      })}
      {me && (
        <PlayerCharacter
          kind={characterKinds[me.role][me.avatar]}
          start={myPosition ? placementFrom(myPosition) : myStart}
          walkGrid={walkGrid}
          forward={viewForward}
          enabled={canMove}
          bodyRef={myBody}
        />
      )}
      <FollowCamera
        target={myBody}
        angle={cameraAngle}
        lookHeight={cameraLookHeight}
      />
    </>
  );
}
