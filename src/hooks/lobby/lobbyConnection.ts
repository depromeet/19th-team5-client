import { apiClient } from '@/apis/client';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import type { AvatarPosition } from '@/hooks/waiting-room/roomSnapshot';

export type LobbyConnectionState =
  | 'connecting'
  | 'joined'
  | 'reconnecting'
  | 'unavailable'
  | 'forbidden'
  | 'replaced'
  | 'closed'
  | 'login';

export type LobbyParticipant = {
  participantId: string;
  nickname: string;
  avatar: string;
};

/**
 * 구독할 수 있는 서버 메시지와 그 payload.
 * 아바타와 접속자 수는 검증을 마친 값을, 채팅은 받은 그대로 넘긴다.
 */
type LobbyEvents = {
  /** 같은 채널 참가자(본인 제외). 늦게 구독해도 마지막 목록을 바로 받는다. */
  'lobby.participants': LobbyParticipant[];
  /** 아바타 위치 스냅샷. 입장한 뒤에 구독하면 그때까지 모은 위치를 바로 받는다. */
  'space.state': AvatarPosition[];
  'space.moved': AvatarPosition;
  /** 전체 로비 접속자 수. 늦게 구독해도 마지막 값을 바로 받는다. */
  'lobby.presence': number;
  'chat.message': unknown;
  'chat.error': unknown;
};
export type LobbyEventType = keyof LobbyEvents;
type Handler<K extends LobbyEventType> = (payload: LobbyEvents[K]) => void;
type Handlers = { [K in LobbyEventType]: Set<Handler<K>> };
type Replays = { [K in LobbyEventType]?: () => LobbyEvents[K] | undefined };

export type LobbyConnection = ReturnType<typeof createLobbyConnection>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}

function isParticipant(value: unknown): value is LobbyParticipant {
  return (
    isRecord(value) &&
    typeof value.participantId === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.avatar === 'string'
  );
}

function isPosition(value: unknown): value is AvatarPosition {
  return (
    isRecord(value) &&
    typeof value.participantId === 'string' &&
    typeof value.x === 'number' &&
    Math.abs(value.x) <= 100 &&
    typeof value.z === 'number' &&
    Math.abs(value.z) <= 100 &&
    typeof value.yawRad === 'number' &&
    Math.abs(value.yawRad) <= 2 * Math.PI &&
    typeof value.pose === 'string'
  );
}

/**
 * 3D 로비 WebSocket(`/ws/lobby`) 하나를 여러 기능이 나눠 쓰게 한다.
 * 받은 메시지를 React 상태에 담지 않고 구독한 쪽에 넘기기만 해서, 아바타 이동처럼 잦은 메시지가
 * 로비 화면을 다시 그리지 않는다. 연결 상태는 `useSyncExternalStore`로 따로 구독한다.
 */
export function createLobbyConnection() {
  const handlers: Handlers = {
    'lobby.participants': new Set(),
    'space.state': new Set(),
    'space.moved': new Set(),
    'lobby.presence': new Set(),
    'chat.message': new Set(),
    'chat.error': new Set(),
  };
  const stateListeners = new Set<() => void>();
  let state: LobbyConnectionState = 'closed';
  let joinedSocket: WebSocket | null = null;
  // 입장할 때마다 늘어난다. 재연결 뒤 현재 위치를 다시 보낼 때 쓴다.
  let generation = 0;
  // 3D 장면은 연결보다 늦게 뜰 수 있어서, 구독하자마자 넘길 마지막 상태를 들고 있는다.
  let others: LobbyParticipant[] | null = null;
  const positions = new Map<string, AvatarPosition>();
  let presence: number | null = null;
  const replays: Replays = {
    'lobby.participants': () => others ?? undefined,
    'space.state': () =>
      state === 'joined' ? [...positions.values()] : undefined,
    'lobby.presence': () => presence ?? undefined,
  };

  function setState(next: LobbyConnectionState) {
    if (state === next) return;
    state = next;
    for (const listener of stateListeners) listener();
  }

  // 한 기능의 오류가 연결이나 다른 기능을 끊지 않게 구독한 쪽마다 따로 감싼다.
  function emit<K extends LobbyEventType>(type: K, payload: LobbyEvents[K]) {
    for (const handler of handlers[type]) {
      try {
        handler(payload);
      } catch (error) {
        reportError(error);
      }
    }
  }

  function forget() {
    joinedSocket = null;
    others = null;
    positions.clear();
    presence = null;
  }

  /** 연결을 시작하고, 연결을 끊는 함수를 돌려준다. */
  function start() {
    const controller = new AbortController();
    const { signal } = controller;
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let retries = 0;
    let selfId = '';

    function reconnect() {
      if (retries >= 4) {
        setState('unavailable');
        window.addEventListener(
          'online',
          () => {
            retries = 0;
            setState('reconnecting');
            void connect();
          },
          { once: true, signal },
        );
        return;
      }
      setState('reconnecting');
      timer = window.setTimeout(
        connect,
        1000 * 2 ** retries++ + Math.random() * 250,
      );
    }

    function receive(ws: WebSocket, type: unknown, payload: unknown) {
      if (type === 'lobby.joined') {
        if (
          isRecord(payload) &&
          typeof payload.participantId === 'string' &&
          payload.participantId
        )
          selfId = payload.participantId;
        return;
      }
      if (!selfId) return;
      if (type === 'lobby.participants') {
        const list = isRecord(payload) ? payload.participants : undefined;
        if (!Array.isArray(list) || list.length > 10) return;
        if (!list.every(isParticipant)) return;
        const next = list.filter(
          ({ participantId }) => participantId !== selfId,
        );
        others = next;
        for (const id of positions.keys()) {
          if (!next.some(({ participantId }) => participantId === id))
            positions.delete(id);
        }
        emit('lobby.participants', next);
      } else if (type === 'space.state') {
        const avatars = isRecord(payload) ? payload.avatars : undefined;
        if (!Array.isArray(avatars) || !avatars.every(isPosition)) return;
        for (const avatar of avatars)
          positions.set(avatar.participantId, avatar);
        if (joinedSocket !== ws) {
          window.clearTimeout(timer);
          retries = 0;
          joinedSocket = ws;
          generation++;
        }
        setState('joined');
        emit('space.state', avatars);
      } else if (type === 'space.moved') {
        if (!isPosition(payload)) return;
        positions.set(payload.participantId, payload);
        emit('space.moved', payload);
      } else if (type === 'lobby.presence') {
        const count = isRecord(payload) ? payload.onlineCount : undefined;
        if (typeof count !== 'number' || !Number.isInteger(count) || count < 0)
          return;
        presence = count;
        emit('lobby.presence', count);
      } else if (type === 'chat.message' || type === 'chat.error') {
        emit(type, payload);
      }
    }

    async function connect() {
      try {
        const { data } = await apiClient.post<{ ticket: string }>(
          '/api/v1/auth/ws-ticket',
          undefined,
          { signal },
        );
        if (signal.aborted) return;
        if (!data.ticket || typeof data.ticket !== 'string')
          throw new Error('Missing lobby ticket');
        const url = new URL(
          import.meta.env.VITE_REALTIME_URL || '/ws',
          location.href,
        );
        url.pathname = `${url.pathname.replace(/\/$/, '')}/lobby`;
        url.searchParams.set('ticket', data.ticket);
        if (url.protocol === 'http:') url.protocol = 'ws:';
        if (url.protocol === 'https:') url.protocol = 'wss:';
        const ws = new WebSocket(url);
        socket = ws;
        timer = window.setTimeout(() => ws.close(4000), 10_000);
        ws.onmessage = ({ data }) => {
          let message: unknown;
          try {
            message = JSON.parse(data);
          } catch {
            ws.close(4000);
            return;
          }
          if (isRecord(message)) receive(ws, message.type, message.payload);
        };
        ws.onclose = ({ code }) => {
          window.clearTimeout(timer);
          selfId = '';
          forget();
          if (code === 1000) setState('closed');
          else if (code === 4003) setState('forbidden');
          else if (code === 4009) setState('replaced');
          else reconnect();
        };
      } catch (error) {
        if (signal.aborted) return;
        const { status } = getApiErrorInfo(error);
        if (status === 401) setState('login');
        else if (status === 403) setState('forbidden');
        else reconnect();
      }
    }

    setState('connecting');
    void connect();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      forget();
      setState('closed');
      if (!socket) return;
      socket.onmessage = socket.onclose = null;
      if (selfId && socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ type: 'lobby.leave' }));
      socket.close();
    };
  }

  return {
    start,
    getState: () => state,
    getGeneration: () => generation,
    subscribeState(listener: () => void) {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    subscribe<K extends LobbyEventType>(type: K, handler: Handler<K>) {
      handlers[type].add(handler);
      const value = replays[type]?.();
      if (value !== undefined) handler(value);
      return () => {
        handlers[type].delete(handler);
      };
    },
    /** 입장을 마친 연결로만 보낸다. 보내지 못하면 false */
    send(type: string, payload?: object) {
      if (state !== 'joined' || joinedSocket?.readyState !== WebSocket.OPEN)
        return false;
      joinedSocket.send(
        JSON.stringify(payload === undefined ? { type } : { type, payload }),
      );
      return true;
    },
  };
}
