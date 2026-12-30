import { apiClient } from './client';

export type Notice = {
  id: number;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
};

function toNotice(value: unknown): Notice | null {
  if (!value || typeof value !== 'object') return null;
  const { id, title, content, pinned, createdAt } = value as Record<
    string,
    unknown
  >;
  if (
    typeof id !== 'number' ||
    typeof title !== 'string' ||
    typeof content !== 'string' ||
    typeof pinned !== 'boolean' ||
    typeof createdAt !== 'string'
  )
    return null;
  return { id, title, content, pinned, createdAt };
}

/** 로비 공지 배너 1건. 비회원도 볼 수 있고, 공지가 없으면 null */
export async function getNoticeBanner(signal: AbortSignal) {
  const { data } = await apiClient.get<{ notice?: unknown }>(
    '/api/v1/notices/banner',
    { signal },
  );
  return toNotice(data?.notice);
}

/** 월드 채팅 패널의 공지 탭 목록. 최신순 */
export async function getNotices(signal: AbortSignal) {
  const { data } = await apiClient.get<{ items?: unknown }>('/api/v1/notices', {
    signal,
  });
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.map(toNotice).filter((item): item is Notice => item !== null);
}
