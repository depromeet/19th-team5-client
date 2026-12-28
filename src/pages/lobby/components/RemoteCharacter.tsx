import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group, Vector3Tuple } from 'three';
import {
  characterHeight,
  characterKinds,
  characterScale,
  characterSitDrop,
} from '@/constants/space/characterModels';
import type { LobbyMember } from '@/hooks/lobby/useLobbyConnection';
import { useCharacterModel } from '@/hooks/space/useCharacterModel';
import { useScreenAnchorTracking } from '@/hooks/space/useScreenAnchorTracking';
import type { CharacterKind } from '@/types/space/character';
import { setPose, sitPose } from '@/utils/space/characterRig';
import type { ScreenPoint } from '@/utils/space/screenAnchor';

export function headPosition(
  body: Group,
  playerKind: CharacterKind | null,
): Vector3Tuple {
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
}

export function RemoteCharacter({ member }: { member: LobbyMember }) {
  // 로비 참가자 정보에는 가입 아바타만 있고 예약 역할은 없다.
  const kind =
    characterKinds.interviewee[member.avatar === '2' ? 'girl' : 'boy'];
  const body = useRef<Group>(null);
  const { model, rig, action } = useCharacterModel(kind, 'Walk • In Place');
  const sitting = useRef(false);
  useFrame(({ invalidate }, delta) => {
    const group = body.current;
    const target = member.target;
    if (!group || !target) return;
    const { x, z, yawRad, pose } = target;
    const sit = pose === 'SIT';
    if (sit !== sitting.current) {
      action?.stop();
      setPose(rig, sit ? sitPose : {});
      if (!sit) action?.play();
      sitting.current = sit;
    }
    group.position.y = sit ? -characterSitDrop : 0;
    const dx = x - group.position.x;
    const dz = z - group.position.z;
    const angle = yawRad - group.rotation.y;
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    const moving = group.visible && Math.hypot(dx, dz) > 0.003;
    const turning = group.visible && Math.abs(turn) > 0.003;
    const blend = 1 - Math.exp(-delta * 22);
    group.position.x += moving ? dx * blend : dx;
    group.position.z += moving ? dz * blend : dz;
    group.rotation.y += turning ? turn * blend : turn;
    group.visible = true;
    if (!sit && action) {
      action.setDuration(0.6).setEffectiveWeight(moving ? 1 : 0);
      action.getMixer().update(delta);
    }
    if (moving || turning) invalidate();
  }, -1);

  // 상호작용 안내와 달리 화면을 벗어난 회원의 이름표는 가장자리에 붙이지 않는다.
  const { width, height } = useThree((state) => state.size);
  const anchor = useMemo(
    () => ({
      ...member.anchor,
      set(point: ScreenPoint | null) {
        member.anchor.set(
          point &&
            point.x >= 0 &&
            point.x <= width &&
            point.y >= 0 &&
            point.y <= height
            ? point
            : null,
        );
      },
    }),
    [member.anchor, width, height],
  );
  useScreenAnchorTracking(anchor, () =>
    body.current?.visible ? headPosition(body.current, kind) : null,
  );

  return (
    <group ref={body} visible={false}>
      <group scale={characterScale}>
        <primitive object={model} />
      </group>
    </group>
  );
}
