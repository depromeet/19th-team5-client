import { apiClient } from './client';

/** 월드 채팅 메시지. REST의 `sentAt`과 WebSocket의 `createTime`을 `sentAt` 하나로 맞춘다. */
export type ChatMessage = {
  messageId: string;
  senderNickname: string;
  text: string;
  sentAt: string;
};

/** 서버 메시지 하나를 검사한다. 형식이 맞지 않으면 null */
export function toChatMessage(
  value: unknown,
  timeKey: 'sentAt' | 'createTime',
): ChatMessage | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const { messageId, senderNickname, text } = record;
  const sentAt = record[timeKey];
  if (
    typeof messageId !== 'string' ||
    !/^[1-9][0-9]*$/.test(messageId) ||
    typeof senderNickname !== 'string' ||
    typeof text !== 'string' ||
    typeof sentAt !== 'string' ||
    Number.isNaN(Date.parse(sentAt))
  )
    return null;
  return { messageId, senderNickname, text, sentAt };
}

/** 최근 30일 안의 월드 채팅을 오래된 순으로 최대 50건 받는다. */
export async function getChatMessages(signal: AbortSignal) {
  const { data } = await apiClient.get<{ items?: unknown }>(
    '/api/v1/lobby/chat-messages',
    { signal },
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  return items
    .map((item) => toChatMessage(item, 'sentAt'))
    .filter((item): item is ChatMessage => item !== null);
}
