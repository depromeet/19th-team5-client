import { expect, type Page, type WebSocketRoute } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

async function enableScene(page: Page) {
  await page.setViewportSize({ width: 720, height: 540 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // CI의 소프트웨어 WebGL에서도 실제 로비를 그린다.
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (key) {
      return key === 0x9246 ? 'Playwright' : original.call(this, key);
    };
  });
  // 이동과 이름표를 검증할 때는 고해상도 메시만 빈 장면으로 대체한다.
  await page.route('**/models/moing/*.glb', (route) =>
    route.fulfill({
      json: { asset: { version: '2.0' }, scene: 0, scenes: [{}] },
    }),
  );
}

test('비회원은 다른 회원과 연결하지 않고 로비를 둘러본다', async ({ page }) => {
  await enableScene(page);
  let tickets = 0;
  await page.route('**/api/v1/auth/ws-ticket', (route) => {
    tickets++;
    return route.fulfill({ status: 401 });
  });
  await page.goto('/lobby');
  await expect(page.getByText('게스트', { exact: true })).toBeVisible({
    timeout: 20000,
  });
  expect(tickets).toBe(0);
});

test('로비 입장과 이동을 알리고 끊기면 새 티켓으로 현재 위치를 다시 보낸다', async ({
  page,
}) => {
  test.setTimeout(90000);
  await mockRoomAccess(page);
  await enableScene(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(String(res.status()));
  });
  let tickets = 0;
  await page.route('**/api/v1/auth/ws-ticket', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers().authorization).toBe('Bearer test');
    return route.fulfill({ json: { ticket: `ticket-${++tickets}` } });
  });
  const sockets: WebSocketRoute[] = [];
  const senders: WebSocketRoute[] = [];
  const moves: { x: number; z: number; yawRad: number; pose: string }[] = [];
  const self = { participantId: 'p1', nickname: 'Member', avatar: '1' };
  const other = { participantId: 'p2', nickname: '로비친구', avatar: '2' };
  const start = { participantId: 'p2', x: 0, z: 6, yawRad: 0, pose: 'STAND' };
  await page.routeWebSocket(/\/ws\/lobby\?ticket=/, (ws) => {
    sockets.push(ws);
    expect(new URL(ws.url()).searchParams.get('ticket')).toBe(
      `ticket-${sockets.length}`,
    );
    ws.onMessage((raw) => {
      const message = JSON.parse(String(raw));
      expect(message.type).toBe('space.move');
      senders.push(ws);
      moves.push(message.payload);
    });
    ws.send(
      JSON.stringify({
        type: 'lobby.joined',
        payload: { participantId: 'p1' },
      }),
    );
    ws.send(
      JSON.stringify({
        type: 'lobby.participants',
        payload: { participants: [self, other] },
      }),
    );
    ws.send(
      JSON.stringify({ type: 'space.state', payload: { avatars: [start] } }),
    );
  });
  await page.goto('/lobby');
  await expect.poll(() => moves.length, { timeout: 30000 }).toBe(1);
  expect(moves[0].pose).toBe('STAND');
  expect(
    Math.hypot(moves[0].x - start.x, moves[0].z - start.z),
  ).toBeGreaterThan(1);
  expect(Math.abs(moves[0].yawRad)).toBeLessThanOrEqual(Math.PI);
  const plate = page.getByText('로비친구', { exact: true });
  await expect(plate).toBeVisible();
  await page.getByRole('button', { name: '면접방 예약', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: '닫기', exact: true })
    .click();
  await expect(plate).toBeVisible();
  expect(tickets).toBe(1);
  const initialX = await plate.evaluate((el) => el.getBoundingClientRect().x);
  sockets[0].send(
    JSON.stringify({
      type: 'space.moved',
      payload: { ...start, x: 3, yawRad: Math.PI },
    }),
  );
  await expect
    .poll(() => plate.evaluate((el) => el.getBoundingClientRect().x))
    .toBeGreaterThan(initialX + 100);
  sockets[0].send(
    JSON.stringify({ type: 'space.moved', payload: { ...start, x: 90 } }),
  );
  await expect(plate).toBeHidden();
  sockets[0].send(JSON.stringify({ type: 'space.moved', payload: start }));
  await expect(plate).toBeVisible();
  await expect(page.getByText('Member', { exact: true })).toHaveCount(1);
  sockets[0].send(
    JSON.stringify({
      type: 'lobby.participants',
      payload: { participants: [self] },
    }),
  );
  await expect(plate).toHaveCount(0);
  await page.keyboard.down('ArrowRight');
  await expect
    .poll(() => moves.at(-1)?.x, { timeout: 10000 })
    .toBeGreaterThan(moves[0].x);
  await expect.poll(() => moves.length, { timeout: 10000 }).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');
  await sockets[0].close({ code: 1013 });
  await expect.poll(() => sockets.length).toBe(2);
  await expect
    .poll(() => senders.includes(sockets[1]), { timeout: 10000 })
    .toBe(true);
  expect(moves.at(-1)?.x).toBeGreaterThan(0);
  await expect(plate).toBeVisible();
  await sockets[1].close({ code: 4009 });
  await expect(plate).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForTimeout(1500);
  expect(tickets).toBe(2);
  expect(errors).toEqual([]);
});

test('네 번의 재시도 후 온라인으로 돌아오면 한 번만 연결하고 권한 거부 뒤에는 멈춘다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await enableScene(page);
  await page.clock.install();
  let tickets = 0;
  await page.route('**/api/v1/auth/ws-ticket', (route) =>
    route.fulfill({ json: { ticket: `retry-${++tickets}` } }),
  );
  const sockets: WebSocketRoute[] = [];
  await page.routeWebSocket(/\/ws\/lobby\?ticket=/, async (ws) => {
    sockets.push(ws);
    if (sockets.length <= 5) await ws.close({ code: 1013 });
  });
  await page.goto('/lobby');
  await expect.poll(() => sockets.length, { timeout: 15000 }).toBe(1);
  // 로비 연결은 3D 장면보다 먼저 열린다. 장면이 첫 프레임을 그린 뒤에 시계를 돌린다.
  await expect(page.getByText('Member', { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await expect
    .poll(async () => {
      await page.clock.fastForward(9000);
      return sockets.length;
    })
    .toBe(5);
  await page.clock.fastForward(30000);
  expect(tickets).toBe(5);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
  });
  await expect.poll(() => sockets.length).toBe(6);
  expect(new URL(sockets[5].url()).searchParams.get('ticket')).toBe('retry-6');
  await sockets[5].close({ code: 4003 });
  await page.clock.fastForward(30000);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.clock.fastForward(30000);
  expect(tickets).toBe(6);
});
