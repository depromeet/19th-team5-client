import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Vector3Tuple } from 'three';
import { Character } from '@/components/space/Character';
import { PlayerCharacter } from '@/components/space/PlayerCharacter';
import { SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import {
  characterHeight,
  characterKinds,
  characterRadius,
} from '@/constants/space/characterModels';
import { waitingRoomStage } from '@/constants/space/stages';
import { useProximity } from '@/hooks/space/useProximity';
import { useScreenAnchorTracking } from '@/hooks/space/useScreenAnchorTracking';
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
  yawToward,
} from '@/utils/space/coordinates';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { isWalkable } from '@/utils/space/walkGrid';
import {
  WaitingRoomBackground,
  waitingRoomView,
} from './WaitingRoomBackground';

const stage = waitingRoomStage;
const { staffSeat, visitorSpot } = stage.hrDesk;

/** 새 어셋의 실제 의자 위치를 사용한다. */
const seats = Object.values(stage.seats);

/** 나는 김대리 앞 대화 자리에서 김대리를 보고 시작한다. */
const myStart = standingPlacement(
  visitorSpot,
  yawToward(visitorSpot, staffSeat),
);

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

/** 김대리에게 말을 걸 수 있는 거리(m). 대화 자리에서 잰다. */
const talkRange = { enter: 1.8, exit: 2.1 };
const talkPoint = (() => {
  const [x, , z] = toThreePosition(visitorSpot);
  return [x, z] as const;
})();

/** 김대리 머리 꼭대기. HUD의 말 걸기 안내를 이 점 위에 띄운다. */
const npcHeadTop = (() => {
  const [x, y, z] = sittingPlacement(staffSeat).position;
  const headTop: Vector3Tuple = [x, y + characterHeight, z];
  return headTop;
})();

type WaitingRoomCanvasProps = {
  participants: readonly Participant[];
  /** 내 캐릭터를 움직일 수 있는지. 다이얼로그가 열려 있거나 카운트다운 중이면 false */
  canMove: boolean;
  /** 내 캐릭터가 김대리에게 말을 걸 수 있는 거리에 들어오거나 벗어날 때 알린다. */
  onNearNpcChange: (isNear: boolean) => void;
  /** 김대리 머리 위 화면 좌표를 HUD에 알릴 곳 */
  npcAnchor: ScreenAnchor;
  /** 참가자 위치(방 기준 좌표) */
  positions?: Record<string, AvatarPosition>;
  /** 내 캐릭터의 위치를 방 기준 좌표로 알릴 곳 */
  onMove?: (movement: Movement) => void;
};

/** 3D 대기실 캔버스. 씬 안에서만 쓸 수 있는 훅(걷기 격자·거리 판정)은 WaitingRoomWorld가 맡는다. */
export function WaitingRoomCanvas(props: WaitingRoomCanvasProps) {
  return (
    <SpaceCanvas
      camera={waitingRoomView.camera}
      background={color.neutral[100]}
    >
      <WaitingRoomWorld {...props} />
    </SpaceCanvas>
  );
}

/**
 * 3D 대기실 장면. 김대리는 인사팀 테이블에, 다른 참가자는 정해진 순서대로 자리에 앉아 있다.
 * 나는 방향키로 걸어 다니고, 김대리 앞에 가까이 가면 말을 걸 수 있다.
 */
function WaitingRoomWorld({
  participants,
  canMove,
  onNearNpcChange,
  npcAnchor,
  positions,
  onMove,
}: WaitingRoomCanvasProps) {
  const myBody = useRef<Group>(null);
  const lastMove = useRef({ time: -Infinity, x: NaN, z: NaN, yawRad: NaN });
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
  const myPosition = me && walkablePosition(positions?.[me.id]);
  const others = participants
    .filter((participant) => !participant.isMe)
    .slice(0, seats.length);

  // 새 배경에서도 김대리 접근 판정과 화면 앵커를 유지한다.
  useProximity({
    target: myBody,
    point: talkPoint,
    ...talkRange,
    onChange: onNearNpcChange,
  });
  useScreenAnchorTracking(npcAnchor, npcHeadTop);

  return (
    <>
      <StageLighting center={roomCenter} reach={8} />
      <WaitingRoomBackground />
      {/* 김대리 */}
      <Character
        kind='interviewer-male'
        placement={sittingPlacement(staffSeat)}
        pose='sit'
      />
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
