import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  type ChatMessage,
  getChatMessages,
  toChatMessage,
} from '@/apis/lobbyApi';
import { useCurrentMember } from '@/hooks/reservation/useMemberReservations';
import { getChatTextError } from '@/utils/worldChatText';
import type { LobbyConnection } from './lobbyConnection';
import { useLobbyConnectionState } from './useLobbyConnection';

/** 화면에 남겨 둘 최근 메시지 수 */
const messageLimit = 200;
/** 서버는 1초에 한 번만 받는다. 시계 오차를 생각해 조금 더 기다린다. */
const sendGap = 1100;
const retryCopy = '다시 시도해주세요.';
const tooFastCopy = '잠시 후 다시 보내주세요.';
const errorCopies: Record<string, string> = {
  RESOURCE_EXHAUSTED: tooFastCopy,
  INVALID_MESSAGE: '보낼 수 없는 메시지예요.',
};

/** messageId는 저장 순서대로 커지는 숫자 문자열이다. */
function compareId(a: string, b: string) {
  return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
}

/**
 * 이력(REST)과 실시간 메시지(WebSocket)를 messageId로 합친다.
 * 서버가 저장한 순서와 도착한 순서가 다를 수 있어 도착 순서 대신 messageId로 정렬한다.
 */
function mergeMessages(list: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(list.map((message) => [message.messageId, message]));
  for (const message of incoming) byId.set(message.messageId, message);
  return [...byId.values()]
    .sort((a, b) => compareId(a.messageId, b.messageId))
    .slice(-messageLimit);
}

/**
 * 로비 월드 채팅. 내가 보낸 메시지도 서버가 저장해 돌려준 뒤에 목록에 넣는다.
 * @param collapsed 접혀 있는 동안 받은 다른 회원의 메시지를 읽지 않은 수로 센다.
 * @param onError 보내지 못했을 때 안내할 문구. 서버가 거절했으면 방금 보낸 문장도 넘긴다.
 */
export function useWorldChat(
  connection: LobbyConnection | null,
  collapsed: boolean,
  onError: (message: string, rejectedText?: string) => void,
) {
  const state = useLobbyConnectionState(connection);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [presence, setPresence] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  const nickname = useCurrentMember()?.nickname;
  const lastSent = useRef({ at: -Infinity, text: '' });
  const report = useEffectEvent(onError);
  const receive = useEffectEvent((message: ChatMessage) => {
    setMessages((list) => mergeMessages(list, [message]));
    if (collapsed && message.senderNickname !== nickname)
      setUnread((count) => count + 1);
  });

  useEffect(() => {
    if (!connection) return;
    const unsubscribers = [
      connection.subscribe('lobby.presence', setPresence),
      connection.subscribe('chat.message', (payload) => {
        const message = toChatMessage(payload, 'createTime');
        if (message) receive(message);
      }),
      connection.subscribe('chat.error', (payload) => {
        const reason =
          payload && typeof payload === 'object' && 'reason' in payload
            ? payload.reason
            : undefined;
        report(
          (typeof reason === 'string' && errorCopies[reason]) || retryCopy,
          lastSent.current.text,
        );
      }),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, [connection]);

  // 끊긴 동안 온 메시지는 다시 오지 않으므로 입장할 때마다 이력을 다시 받아 합친다.
  useEffect(() => {
    if (state !== 'joined') return;
    const controller = new AbortController();
    getChatMessages(controller.signal).then(
      (items) => setMessages((list) => mergeMessages(list, items)),
      // 이력을 받지 못해도 실시간 메시지는 계속 보여준다.
      () => {},
    );
    return () => controller.abort();
  }, [state]);

  /** 보냈으면 true. 보내기 전에 막으면 onError로 안내한다. */
  function send(draft: string) {
    const text = draft.trim();
    if (!text || !connection) return false;
    const error = getChatTextError(text);
    if (error) {
      onError(error);
      return false;
    }
    if (performance.now() - lastSent.current.at < sendGap) {
      onError(tooFastCopy);
      return false;
    }
    if (!connection.send('chat.send', { text })) {
      onError(retryCopy);
      return false;
    }
    lastSent.current = { at: performance.now(), text };
    return true;
  }

  return {
    state,
    messages,
    // 접속자 수는 입장해 있는 동안만 보여준다.
    presence: state === 'joined' ? presence : null,
    unread,
    clearUnread: () => setUnread(0),
    send,
  };
}
