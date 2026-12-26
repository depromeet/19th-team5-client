import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { Mesh } from 'three';
import { useSpaceGltf } from '@/hooks/space/useSpaceGltf';

type StageModelProps = {
  url: string;
  showCeiling?: boolean;
};

/** 45도 시야를 가리는 천장·외벽 등은 실내 시점에서만 표시한다. */
export function StageModel({ url, showCeiling = false }: StageModelProps) {
  const { scene } = useSpaceGltf(url);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    scene.traverse((object) => {
      if (object.userData.rt_ceiling) object.visible = showCeiling;
      if (!(object instanceof Mesh)) return;
      // 공간에는 이미 조명과 색 보정이 구워져 있다.
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      for (const material of materials) material.toneMapped = false;
    });
    invalidate();
  }, [scene, showCeiling, invalidate]);

  return <primitive object={scene} />;
}
