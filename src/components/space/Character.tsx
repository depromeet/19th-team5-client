import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { characterScale } from '@/constants/space/characterModels';
import { useCharacterModel } from '@/hooks/space/useCharacterModel';
import type { CharacterKind, CharacterPose } from '@/types/space/character';
import type { Placement } from '@/types/space/stage';
import { setPose, sitPose } from '@/utils/space/characterRig';

type CharacterProps = {
  kind: CharacterKind;
  /** 발밑 위치와 바라보는 방향(three.js 좌표) */
  placement: Placement;
  pose?: CharacterPose;
};

/**
 * 제자리에 있는 면접자·면접관 캐릭터(NPC, 다른 참가자).
 * 내가 조작하는 캐릭터는 PlayerCharacter를 쓴다.
 */
export function Character({ kind, placement, pose = 'stand' }: CharacterProps) {
  const idle = kind === 'bitnari' || kind === 'hamster';
  const { model, rig, action } = useCharacterModel(
    kind,
    idle
      ? 'Lobby Idle'
      : kind === 'interview-assistant'
        ? 'Welcome • This way'
        : undefined,
  );
  const invalidate = useThree((state) => state.invalidate);

  useFrame((_, delta) => {
    if (idle) action?.getMixer().update(delta);
  });

  useLayoutEffect(() => {
    setPose(rig, pose === 'sit' ? sitPose : {});
    invalidate();
  }, [rig, pose, invalidate]);

  return (
    <group position={placement.position} rotation-y={placement.yaw}>
      <group scale={characterScale}>
        <primitive object={model} />
      </group>
    </group>
  );
}
