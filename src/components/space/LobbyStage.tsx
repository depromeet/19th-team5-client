import { lobbyStage } from '@/constants/space/stages';
import { toThreePosition } from '@/utils/space/coordinates';
import { StageLighting } from './StageLighting';
import { StageModel } from './StageModel';

const { area, url } = lobbyStage;
const center = toThreePosition({
  x: area.x + area.width / 2,
  y: area.y + area.depth / 2,
});
export function LobbyStage({ landing = false }) {
  return (
    <>
      <StageLighting center={center} reach={17} />
      <StageModel url={url} showCeiling={landing} />
    </>
  );
}
