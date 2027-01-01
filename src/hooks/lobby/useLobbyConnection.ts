import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  createLobbyConnection,
  type LobbyConnection,
  type LobbyConnectionState,
} from './lobbyConnection';

/**
 * 로비 화면이 소유하는 로비 연결. 3D 장면을 불러오지 못해도 채팅과 접속자 수는 이 연결로 받는다.
 * 돌려주는 객체는 화면이 사라질 때까지 같아서, 구독한 쪽이 다시 구독하지 않는다.
 */
export function useLobbyConnection(enabled: boolean) {
  const [connection] = useState(createLobbyConnection);
  useEffect(
    () => (enabled ? connection.start() : undefined),
    [connection, enabled],
  );
  return connection;
}

const closed = () => 'closed' as const;
const ignore = () => () => {};

/** 연결 상태가 바뀔 때만 다시 그린다. 연결이 없으면 'closed' */
export function useLobbyConnectionState(
  connection: LobbyConnection | null,
): LobbyConnectionState {
  return useSyncExternalStore(
    connection?.subscribeState ?? ignore,
    connection?.getState ?? closed,
  );
}
