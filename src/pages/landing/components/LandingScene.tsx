import { LobbyStage } from '@/components/space/LobbyStage';
import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { color } from '@/styles/token';

// 로비 입구에서 안내 데스크를 바라본다. 대체 이미지(lobby.webp)도 같은 구도다.
const camera: SpaceCamera = {
  position: [14, 5, -1],
  target: [14, 1, -12],
  fov: 49,
};

export function LandingScene() {
  return (
    <SpaceCanvas camera={camera} background={color.sky[50]}>
      <LobbyStage />
    </SpaceCanvas>
  );
}
