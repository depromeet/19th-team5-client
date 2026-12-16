import { lobbyStage } from '@/constants/space/stages';
import { toThreePosition } from '@/utils/space/coordinates';
import { StageLighting } from './StageLighting';
import { StageModel } from './StageModel';

const { area, url } = lobbyStage;
const center = toThreePosition({
  x: area.x + area.width / 2,
  y: area.y + area.depth / 2,
});
// 랜딩과 로비 모두 남쪽에서 바라보므로 입구의 유리벽을 걷어 낸다.
const cutaway = { area, edges: ['south'] } as const;

export function LobbyStage() {
  return (
    <>
      <StageLighting center={center} reach={17} />
      <StageModel url={url} cutaway={cutaway} />
    </>
  );
}
