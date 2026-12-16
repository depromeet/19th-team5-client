import { type SpaceCamera, SpaceCanvas } from '@/components/space/SpaceCanvas';
import { StageLighting } from '@/components/space/StageLighting';
import { StageModel } from '@/components/space/StageModel';
import { lobbyStage } from '@/constants/space/stages';
import { color } from '@/styles/token';
import { toThreePosition } from '@/utils/space/coordinates';

const { area } = lobbyStage;
const center = toThreePosition({
  x: area.x + area.width / 2,
  y: area.y + area.depth / 2,
});
// 로비 입구에서 안내 데스크를 바라본다. 대체 이미지(lobby.webp)도 같은 구도다.
const camera: SpaceCamera = {
  position: [14, 5, -1],
  target: [14, 1, -12],
  fov: 49,
};
const cutaway = { area, edges: ['south'] } as const;

export function LandingScene() {
  return (
    <SpaceCanvas camera={camera} background={color.sky[50]}>
      <StageLighting center={center} reach={17} />
      <StageModel url={lobbyStage.url} cutaway={cutaway} />
    </SpaceCanvas>
  );
}
