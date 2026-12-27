import { expect, type Page, test } from '@playwright/test';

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

async function enableLobbyScene(page: Page) {
  await page.route('**/src/utils/space/webgl.ts*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'export const canRenderSpaceScene = () => true',
    }),
  );
}

test('게스트 이름표는 머리 위 24px에 있고 활성 안내와 8px 떨어져 있다', async ({
  page,
}) => {
  await enableLobbyScene(page);
  // GPU 없이도 실제 HUD를 검증할 수 있도록 3D 장면의 위치와 근접 신호만 보낸다.
  await page.route('**/LobbyCanvas.tsx*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `export function LobbyCanvas({ playerAnchor, kioskAnchor, onNearbyChange }) {
        requestAnimationFrame(() => {
          playerAnchor.set({ x: 450, y: 320, visible: true });
          kioskAnchor.set({ x: 640, y: 160, visible: true });
          onNearbyChange('kiosk', true);
        });
        return null;
      }`,
    }),
  );
  await page.goto('/lobby');
  const plate = page.getByText('게스트', { exact: true });
  await expect(plate).toBeVisible();
  await expect(plate).toHaveCSS('pointer-events', 'none');
  await expect(plate).toHaveJSProperty('tabIndex', -1);
  const prompt = page.getByRole('button', {
    name: 'Space 예약 키오스크 사용하기',
  });
  await expect(prompt).toBeEnabled();
  const stage = await page.getByRole('main').boundingBox();
  const name = await plate.boundingBox();
  const hint = await prompt.boundingBox();
  if (!stage || !name || !hint)
    throw new Error('로비 안내 위치를 찾지 못했습니다.');
  expect(name.height).toBe(44);
  expect(name.x + name.width / 2).toBeCloseTo(stage.x + 450, 1);
  expect(name.y + name.height).toBe(stage.y + 320 - 24);
  expect(name.y - hint.y - hint.height).toBe(8);
});

test('3D 로비를 불러오는 동안 세 상호작용 안내를 모두 숨긴다', async ({
  page,
}) => {
  await enableLobbyScene(page);
  await page.route('**/LobbyCanvas.tsx*', () => {
    // 장면 모듈이 도착하기 전 상태를 유지한다.
  });
  await page.goto('/lobby', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('3D 로비를 불러오는 중')).toBeVisible();
  await expect(page.getByText('게스트', { exact: true })).toBeHidden();
  await expect(
    page.getByRole('button', {
      name: /면접 연습장|예약 키오스크 사용하기|파우더룸/,
    }),
  ).toHaveCount(0);
});
