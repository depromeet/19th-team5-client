import { expect, type WebSocketRoute } from '@playwright/test';
import { test } from '../support/contract.ts';
import { type LobbyChatItem, mockLobby } from '../support/lobby.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

test('keeps the selected tab when expanding and collapsing world chat', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/lobby');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const open = button('월드 채팅과 공지 펼치기');
  await open.click();
  await button('공지').click();
  await button('전체 보기').click();
  const dialog = page.getByRole('dialog', { name: '월드 채팅과 공지' });
  await expect(dialog).toBeVisible();
  expect(await dialog.boundingBox()).toMatchObject({
    x: 348,
    y: 80,
    width: 1224,
    height: 1000,
  });
  await expect(button('공지')).toHaveAttribute('aria-pressed', 'true');
  await button('월드 채팅').click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button('월드 채팅')).toHaveAttribute('aria-pressed', 'true');
  await button('월드 채팅 접기').click();
  await expect(open).toBeVisible();
});

const chat = (
  messageId: string,
  senderNickname: string,
  text: string,
  senderAvatarId: number | null = 1,
): LobbyChatItem => ({
  messageId,
  senderNickname,
  senderAvatarId,
  text,
  sentAt: '2026-12-20T11:31:00.000Z',
});
const maintenance = {
  id: 7,
  title: '11월 21일 새벽 서비스 점검 안내',
  content: '오전 2시부터 4시까지 서비스 이용이 잠시 중단돼요.',
  pinned: true,
  createdAt: '2026-11-20T03:00:00Z',
};

test('메시지를 스크롤해도 공지 배너와 아바타의 상단 정렬을 유지한다', async ({
  page,
}) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      browserErrors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) browserErrors.push(response.url());
  });
  await disableWebGL(page);
  await mockRoomAccess(page);
  await mockLobby(page, {
    ticket: false,
    banner: maintenance,
    history: Array.from({ length: 30 }, (_, index) =>
      chat(String(index + 1), '조용한 고래', `메시지 ${index + 1}`),
    ),
  });
  await page.goto('/lobby');
  await page.getByRole('button', { name: '월드 채팅과 공지 펼치기' }).click();

  const panel = page.getByRole('region', { name: '월드 채팅' });
  const dialog = page.getByRole('dialog', { name: '월드 채팅과 공지' });
  for (const chatView of [panel, dialog]) {
    const rows = chatView.getByRole('listitem');
    await expect(rows).toHaveCount(30);
    const banner = chatView.getByText(maintenance.title);
    const feed = banner.locator('..');

    await feed.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(rows.first()).toBeInViewport();
    const bannerTop = (await banner.boundingBox())?.y;

    await feed.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect(rows.first()).not.toBeInViewport();
    await expect(rows.last()).toBeInViewport();
    await expect(banner).toBeInViewport();
    expect((await banner.boundingBox())?.y).toBe(bannerTop);
    const lastRow = rows.last();
    expect((await lastRow.locator('img').boundingBox())?.y).toBe(
      (await lastRow.boundingBox())?.y,
    );

    if (chatView === panel)
      await panel.getByRole('button', { name: '전체 보기' }).click();
  }
  expect(browserErrors).toEqual([]);
});

test('회원은 3D 로비 없이도 월드 채팅을 주고받고 끊긴 동안의 메시지를 다시 받는다', async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await disableWebGL(page);
  await mockRoomAccess(page);
  let history = [
    chat('41', '조용한 고래', '오늘 8시 디자인 방 같이 들어가실 분!', 2),
  ];
  const sockets: WebSocketRoute[] = [];
  const sent: unknown[] = [];
  await mockLobby(page, {
    ticket: false,
    history: () => history,
    banner: { ...maintenance, title: '11.21 (토) 02–04시 서버 점검이 있어요' },
    notices: [maintenance],
    onSocket: (ws) => {
      sockets.push(ws);
      ws.onMessage((raw) => sent.push(JSON.parse(String(raw))));
      ws.send(
        JSON.stringify({
          type: 'lobby.presence',
          payload: { onlineCount: 128 },
        }),
      );
    },
  });
  await page.goto('/lobby');
  const bar = page.getByRole('button', { name: '월드 채팅과 공지 펼치기' });
  await expect(bar).toContainText('11.21 (토) 02–04시 서버 점검이 있어요');
  await expect.poll(() => sockets.length).toBe(1);
  const receive = (
    messageId: string,
    senderNickname: string,
    text: string,
    senderAvatar = '1',
  ) =>
    sockets.at(-1)?.send(
      JSON.stringify({
        type: 'chat.message',
        payload: {
          messageId,
          senderNickname,
          senderAvatar,
          text,
          createTime: '2026-12-20T11:32:00.000Z',
        },
      }),
    );

  // 접혀 있는 동안 받은 메시지는 읽지 않은 수로 알린다.
  receive(
    '42',
    '단단한 곰',
    '면접관 처음인데 질문 몇 개 준비하면 될까요?',
    '2',
  );
  await expect(bar.getByText('1', { exact: true })).toBeVisible();
  await bar.click();
  const panel = page.getByRole('region', { name: '월드 채팅' });
  await expect(panel.getByText('128명 접속')).toBeVisible();
  await expect(panel.getByRole('listitem')).toHaveText([
    /조용한 고래.*오늘 8시 디자인 방 같이 들어가실 분!/,
    /단단한 곰.*면접관 처음인데 질문 몇 개 준비하면 될까요\?/,
  ]);
  const boy = '/images/signup/boyProfile.png';
  const girl = '/images/signup/girlProfile.png';
  const avatars = () =>
    panel
      .getByRole('listitem')
      .locator('img')
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute('src')),
      );
  // 이력은 숫자, 실시간 메시지는 문자열로 아바타가 온다.
  await expect.poll(avatars).toEqual([girl, girl]);
  await expect(panel.getByRole('button', { name: /답장|신고/ })).toHaveCount(0);

  // 서버가 저장해 돌려준 뒤에 내 메시지가 목록에 들어간다.
  const input = panel.getByRole('textbox', { name: '메시지 보내기' });
  await input.fill('  안녕하세요  ');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect
    .poll(() => sent)
    .toEqual([{ type: 'chat.send', payload: { text: '안녕하세요' } }]);
  await expect(panel.getByText('안녕하세요', { exact: true })).toHaveCount(0);
  receive('43', 'Member', '안녕하세요');
  await expect(panel.getByText('안녕하세요', { exact: true })).toBeVisible();

  // 금칙어는 보내지 않고, 서버가 거절하면 보낸 문장을 입력창에 되돌린다.
  await input.fill('멍청이');
  await input.press('Enter');
  await expect(page.getByRole('alert')).toHaveText(
    '부적절한 표현이 포함되어 있어요.',
  );
  await expect(input).toHaveValue('멍청이');
  await page.waitForTimeout(1200);
  await input.fill('두 번째 메시지');
  await panel.getByRole('button', { name: '메시지 보내기' }).click();
  await expect.poll(() => sent.length).toBe(2);
  await expect(input).toHaveValue('');
  sockets[0].send(
    JSON.stringify({
      type: 'chat.error',
      payload: {
        reason: 'UNAVAILABLE',
        message: 'core unavailable',
        metadata: { cause: 'core-unavailable' },
      },
    }),
  );
  await expect(page.getByRole('alert')).toHaveText('다시 시도해주세요.');
  await expect(input).toHaveValue('두 번째 메시지');

  // 끊긴 동안 저장된 메시지는 다시 입장할 때 이력으로 받아 중복 없이 합친다.
  history = [
    ...history,
    chat('43', 'Member', '안녕하세요'),
    chat('44', '탈퇴한 사용자', '2부 질문 3개면 충분해요 :)', null),
  ];
  await sockets[0].close({ code: 1013 });
  await expect.poll(() => sockets.length, { timeout: 10000 }).toBe(2);
  await expect(panel.getByRole('listitem')).toHaveText([
    /오늘 8시 디자인 방/,
    /면접관 처음인데/,
    /안녕하세요/,
    /2부 질문 3개면 충분해요/,
  ]);
  // 탈퇴한 발신자는 기본 얼굴로 보여준다.
  await expect.poll(avatars).toEqual([girl, girl, boy, boy]);

  await panel.getByRole('button', { name: '전체 보기' }).click();
  const dialog = page.getByRole('dialog', { name: '월드 채팅과 공지' });
  await dialog.getByRole('button', { name: '공지', exact: true }).click();
  await expect(dialog.getByRole('listitem')).toHaveText([
    /11월 21일 새벽 서비스 점검 안내.*오전 2시부터 4시까지.*운영팀 · 11월 20일/,
  ]);
  await expect(
    dialog.getByRole('textbox', { name: '메시지 보내기' }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});

test('비회원은 공지 배너만 보고 월드 채팅을 열면 로그인으로 이동한다', async ({
  page,
}) => {
  await disableWebGL(page);
  let tickets = 0;
  await page.route('**/api/v1/auth/ws-ticket', (route) => {
    tickets++;
    return route.fulfill({ status: 401 });
  });
  await page.route('**/api/v1/notices/banner', (route) =>
    route.fulfill({ json: { notice: maintenance } }),
  );
  await page.goto('/lobby');
  const bar = page.getByRole('button', { name: '로그인하고 월드 채팅 보기' });
  await expect(bar).toContainText(maintenance.title);
  await bar.click();
  await expect(page).toHaveURL('/login');
  expect(tickets).toBe(0);
});
