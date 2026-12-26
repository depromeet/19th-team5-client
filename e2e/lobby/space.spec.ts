import { expect, test } from '@playwright/test';

test('각 공간 시작점과 양쪽 통로 입구에 설 수 있고 키오스크까지 직진할 수 있다', async ({
  page,
}) => {
  await page.goto('/login');
  const blocked = await page.evaluate(async () => {
    const stagePath = '/src/constants/space/stages.ts';
    const modelPath = '/src/constants/space/characterModels.ts';
    const gridPath = '/src/utils/space/walkGrid.ts';
    const {
      lobbyStage,
      powderStage,
      candWait01Stage,
      intWait01Stage,
      interview01AStage,
    } = await import(stagePath);
    const { characterRadius } = await import(modelPath);
    const { createWalkGrid, isWalkable } = await import(gridPath);
    const blocked: string[] = [];
    for (const [stage, start] of [
      [lobbyStage, lobbyStage.entrance],
      [powderStage, powderStage.entrance],
      [candWait01Stage, candWait01Stage.hrDesk.visitorSpot],
      [intWait01Stage, intWait01Stage.spawn],
      [interview01AStage, interview01AStage.spawn],
    ]) {
      const source = stage.walkGrid;
      const grid = createWalkGrid(
        await (await fetch(source.url)).arrayBuffer(),
        source,
        characterRadius,
      );
      if (!isWalkable(grid, start.x, start.y)) blocked.push(stage.url);
      if (stage !== lobbyStage) continue;
      for (let y = start.y; y <= stage.kiosk.visitorSpot.y; y += source.cell) {
        if (!isWalkable(grid, start.x, y)) blocked.push('키오스크');
      }
      if (!isWalkable(grid, stage.practiceDoor.x, stage.practiceDoor.y))
        blocked.push('면접 연습장 입구');
      if (!isWalkable(grid, stage.powderDoor.x, stage.powderDoor.y))
        blocked.push('파우더룸 입구');
    }
    return blocked;
  });
  expect(blocked).toEqual([]);
});

test('3D 로비를 불러오는 동안 세 상호작용 안내를 모두 숨긴다', async ({
  page,
}) => {
  // GPU가 없는 환경에서도 로비가 로딩 중인 시점을 확인한다.
  await page.route('**/src/utils/space/webgl.ts*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'export const canRenderSpaceScene = () => true',
    }),
  );
  await page.route('**/LobbyCanvas.tsx*', () => {
    // 장면 모듈이 도착하기 전 상태를 유지한다.
  });
  await page.goto('/lobby', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('3D 로비를 불러오는 중')).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: /면접 연습장|예약 키오스크 사용하기|파우더룸/,
    }),
  ).toHaveCount(0);
});
