import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { Character } from '@/components/space/Character';
import { PlayerCharacter } from '@/components/space/PlayerCharacter';
import { SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import {
  characterKinds,
  characterRadius,
} from '@/constants/space/characterModels';
import { waitingRoomStage } from '@/constants/space/stages';
import { useWalkGrid } from '@/hooks/space/useWalkGrid';
import type {
  AvatarPosition,
  Movement,
} from '@/hooks/waiting-room/roomSnapshot';
import { color } from '@/styles/token';
import type { Placement } from '@/types/space/stage';
import type { Participant } from '@/types/waiting-room/participant';
import {
  sittingPlacement,
  standingPlacement,
  toThreePosition,
  toThreeYaw,
} from '@/utils/space/coordinates';
import { isWalkable } from '@/utils/space/walkGrid';
import {
  WaitingRoomBackground,
  waitingRoomView,
} from './WaitingRoomBackground';

const stage = waitingRoomStage;

/** 새 어셋의 실제 의자 위치를 사용한다. */
const seats = Object.values(stage.seats);

/** 나는 Welcome 카메라에 보이는 중앙의 빈 공간에서 시작한다. */
const myStart = standingPlacement(stage.spawn, toThreeYaw(stage.spawn.rotz));

const roomCenter = toThreePosition({ x: 0, y: 0 });

/** 이동 좌표는 서버와 동일하게 방 원점을 기준으로 주고받는다. */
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
    <SpaceCanvas
      camera={waitingRoomView.camera}
      background={color.neutral[100]}
    >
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
  const walkGrid = useWalkGrid(waitingRoomView.walkGrid, characterRadius);
  const walkablePosition = (position: AvatarPosition | undefined) =>
    position &&
    isWalkable(walkGrid, position.x + originX, -(position.z + originZ))
      ? position
      : undefined;
  const me = participants.find((participant) => participant.isMe);
  const others = participants
    .filter((participant) => !participant.isMe)
    .slice(0, seats.length);
  const myPosition = me && walkablePosition(positions?.[me.id]);

  return (
    <>
      <StageLighting center={roomCenter} reach={8} />
      <WaitingRoomBackground />
      {others.map((participant, index) => {
        const position = walkablePosition(positions?.[participant.id]);
        return (
          <Character
            key={participant.id}
            kind={characterKinds[participant.role][participant.avatar]}
            placement={
              position
                ? placementFrom(position)
                : sittingPlacement(seats[index])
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
          forward={waitingRoomView.forward}
          enabled={canMove}
          bodyRef={myBody}
        />
      )}
    </>
  );
}
