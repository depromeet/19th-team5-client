import { LobbyStage } from '@/components/space/LobbyStage';
import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { color } from '@/styles/token';

// 로비 입구에서 안내 데스크를 바라본다.
const camera: SpaceCamera = {
  position: [0, 5, 9],
  target: [0, 1, -2],
  fov: 49,
};

export function LandingScene() {
  return (
    <SpaceCanvas camera={camera} background={color.sky[50]}>
      <LobbyStage landing />
    </SpaceCanvas>
  );
}
