import type { BrowserContext, Page, WebSocketRoute } from '@playwright/test';

export type LobbyChatItem = {
  messageId: string;
  senderNickname: string;
  /** 탈퇴한 발신자는 null */
  senderAvatarId: number | null;
  text: string;
  sentAt: string;
};

export type LobbyNotice = {
  id: number;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
};

/**
 * 로비가 3D 장면과 따로 여는 요청(공지·월드 채팅 이력·로비 WebSocket)에 빈 응답을 준다.
 * 페이지(또는 컨텍스트)의 다른 API 모킹보다 나중에 등록해야 이 응답이 쓰인다.
 * 테스트가 직접 다루려면 그 뒤에 다시 등록한다.
 */
export async function mockLobby(
  page: Page | BrowserContext,
  {
    history = [],
    banner = null,
    notices = [],
    ticket = true,
    onSocket,
  }: {
    /** 입장할 때마다 내려줄 채팅 이력. 함수면 요청할 때마다 부른다. */
    history?: LobbyChatItem[] | (() => LobbyChatItem[]);
    banner?: LobbyNotice | null;
    notices?: LobbyNotice[];
    /** 페이지가 이미 WebSocket 티켓을 내려주면 false */
    ticket?: boolean;
    /** 입장 메시지를 보낸 뒤 테스트가 소켓을 다룰 수 있게 넘긴다. */
    onSocket?: (ws: WebSocketRoute) => void;
  } = {},
) {
  await page.route('**/api/v1/notices/banner', (route) =>
    route.fulfill({ json: { notice: banner } }),
  );
  await page.route('**/api/v1/notices', (route) =>
    route.fulfill({ json: { items: notices } }),
  );
  await page.route('**/api/v1/lobby/chat-messages', (route) =>
    route.fulfill({
      json: { items: typeof history === 'function' ? history() : history },
    }),
  );
  if (ticket)
    await page.route('**/api/v1/auth/ws-ticket', (route) =>
      route.fulfill({ json: { ticket: 'lobby-ticket', expiresIn: 30 } }),
    );
  await page.routeWebSocket(/\/ws\/lobby\?ticket=/, (ws) => {
    const self = { participantId: 'self', nickname: 'Member', avatar: '1' };
    for (const message of [
      { type: 'lobby.joined', payload: { participantId: 'self' } },
      { type: 'lobby.participants', payload: { participants: [self] } },
      { type: 'space.state', payload: { avatars: [] } },
      { type: 'lobby.presence', payload: { onlineCount: 1 } },
    ])
      ws.send(JSON.stringify(message));
    onSocket?.(ws);
  });
}
