import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { Mesh, PerspectiveCamera } from 'three';
import type { SpaceCamera } from '@/components/space/SpaceCanvas';
import { waitingRoomStage } from '@/constants/space/stages';
import { useSpaceGltf } from '@/hooks/space/useSpaceGltf';
import type { WalkGridSource } from '@/types/space/stage';

/** 두 역할이 공유하는 GLB의 Welcome 카메라와 화면 기준 이동 방향. */
export const waitingRoomView = {
  camera: { position: [0, 1.56, 8.02], target: [0, 1.56, 7.02], fov: 54.09 },
  forward: [0, -1] as const,
  walkGrid: waitingRoomStage.walkGrid,
} satisfies {
  camera: SpaceCamera;
  forward: readonly [number, number];
  walkGrid: WalkGridSource;
};

/** 베이크된 실내·도시·하늘을 원본 Welcome 카메라의 시점에서 전체 캔버스에 그린다. */
export function WaitingRoomBackground() {
  const { scene, cameras } = useSpaceGltf(waitingRoomStage.url);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const source = cameras[0];

  useLayoutEffect(() => {
    // 색과 조명이 이미 굽혀진 배경에 다시 톤 매핑하거나 그림자를 만들지 않는다.
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      for (const material of materials) material.toneMapped = false;
    });
    invalidate();
  }, [scene, invalidate]);

  useLayoutEffect(() => {
    if (
      !(source instanceof PerspectiveCamera) ||
      !(camera instanceof PerspectiveCamera)
    )
      return;
    source.updateWorldMatrix(true, false);
    source.matrixWorld.decompose(
      camera.position,
      camera.quaternion,
      camera.scale,
    );
    const aspect = size.width / Math.max(size.height, 1);
    const vertical = (source.fov * Math.PI) / 180;
    // 좁은 화면에서도 실내 좌우 구도가 잘리지 않도록 세로 시야각을 확장한다.
    camera.fov = Math.max(
      source.fov,
      (2 * Math.atan((Math.tan(vertical / 2) * source.aspect) / aspect) * 180) /
        Math.PI,
    );
    camera.aspect = aspect;
    camera.near = source.near;
    camera.far = source.far;
    camera.updateProjectionMatrix();
    invalidate();
  }, [source, camera, size.width, size.height, invalidate]);

  return <primitive object={scene} />;
}
