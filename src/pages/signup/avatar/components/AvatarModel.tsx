import { Canvas } from '@react-three/fiber';
import { Suspense, useLayoutEffect } from 'react';
import { Character } from '@/components/space/Character';
import { characterKinds } from '@/constants/space/characterModels';
import type { Avatar } from '@/types/signup';

type Props = { avatar: Avatar; angle: number; onReady: () => void };

function Model({ avatar, angle, onReady }: Props) {
  useLayoutEffect(onReady, [onReady]);
  return (
    <Character
      kind={characterKinds.interviewee[avatar]}
      placement={{ position: [0, -1, 0], yaw: (angle * Math.PI) / 180 }}
    />
  );
}

export default function AvatarModel(props: Props) {
  return (
    <Canvas
      aria-hidden
      frameloop='demand'
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6], fov: 34 }}
    >
      <hemisphereLight args={['#ffffff', '#fff2ee', 3.8]} />
      <directionalLight position={[3, 5, 4]} intensity={3.1} />
      <Suspense fallback={null}>
        <Model {...props} />
      </Suspense>
    </Canvas>
  );
}
