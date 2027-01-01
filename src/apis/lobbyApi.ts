import { apiClient } from './client';

/**
 * 월드 채팅 메시지. REST의 `sentAt`·`senderAvatarId`와
 * WebSocket의 `createTime`·`senderAvatar`를 한 모양으로 맞춘다.
 */
export type ChatMessage = {
  messageId: string;
  senderNickname: string;
  /** 탈퇴했거나 알 수 없는 발신자는 null */
  senderAvatarId: number | null;
  text: string;
  sentAt: string;
};

/** REST는 숫자, WebSocket은 "1" 같은 문자열로 준다. 아바타만 틀린 메시지는 버리지 않고 기본 얼굴로 보여준다. */
function toAvatarId(value: unknown) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : null;
  if (typeof value === 'string' && /^[1-9][0-9]*$/.test(value))
    return Number(value);
  return null;
}

/** 서버 메시지 하나를 검사한다. 형식이 맞지 않으면 null */
export function toChatMessage(
  value: unknown,
  source: 'rest' | 'socket',
): ChatMessage | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const { messageId, senderNickname, text } = record;
  const sentAt = record[source === 'rest' ? 'sentAt' : 'createTime'];
  if (
    typeof messageId !== 'string' ||
    !/^[1-9][0-9]*$/.test(messageId) ||
    typeof senderNickname !== 'string' ||
    typeof text !== 'string' ||
    typeof sentAt !== 'string' ||
    Number.isNaN(Date.parse(sentAt))
  )
    return null;
  const senderAvatarId = toAvatarId(
    record[source === 'rest' ? 'senderAvatarId' : 'senderAvatar'],
  );
  return { messageId, senderNickname, senderAvatarId, text, sentAt };
}

/** 최근 30일 안의 월드 채팅을 오래된 순으로 최대 50건 받는다. */
export async function getChatMessages(signal: AbortSignal) {
  const { data } = await apiClient.get<{ items?: unknown }>(
    '/api/v1/lobby/chat-messages',
    { signal },
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  return items
    .map((item) => toChatMessage(item, 'rest'))
    .filter((item): item is ChatMessage => item !== null);
}
