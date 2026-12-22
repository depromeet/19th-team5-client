import { useEffect, useState } from 'react';
import { apiClient } from '@/apis/client';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';

import { isDemoRoom } from '@/constants/demoRoom';
import { emptyRoom, roomSnapshot } from './roomSnapshot';

type ConnectionState =
  | 'connecting'
  | 'joined'
  | 'reconnecting'
  | 'unavailable'
  | 'forbidden'
  | 'replaced'
  | 'noShow'
  | 'closed'
  | 'login';

export function useRoomConnection(roomId: string) {
  const [state, setState] = useState<ConnectionState>('connecting');

  const [room, setRoom] = useState(emptyRoom);
  const [channel, setChannel] = useState<WebSocket | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let joined = false;
    let retries = 0;

    function reconnect() {
      if (retries >= 3) {
        setState('unavailable');
        return;
      }
      setState('reconnecting');
      const delay = 1000 * 2 ** retries + Math.random() * 250;
      retries++;
      timer = window.setTimeout(connect, delay);
    }

    async function connect() {
      const { signal } = controller;
      if (signal.aborted) return;
      try {
        const url = new URL(
          import.meta.env.VITE_REALTIME_URL || '/ws',
          location.href,
        );
        if (url.protocol === 'http:') url.protocol = 'ws:';
        if (url.protocol === 'https:') url.protocol = 'wss:';
        const { data } = await apiClient.post<{ ticket: string }>(
          '/api/v1/auth/ws-ticket',
          undefined,
          { signal },
        );
        if (signal.aborted) return;
        if (!data.ticket) throw new Error('Missing room ticket');
        url.searchParams.set('ticket', data.ticket);
        const ws = new WebSocket(url);
        socket = ws;
        timer = window.setTimeout(() => ws.close(4000), 10_000);
        function invalidMessage() {
          window.clearTimeout(timer);
          ws.onclose = null;
          ws.close(1000);
          setState('unavailable');
        }
        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'room.join',
              payload: { interviewId: roomId },
            }),
          );
        };
        ws.onmessage = ({ data }) => {
          if (ws !== socket || signal.aborted) return;
          try {
            const event = JSON.parse(data);
            if (
              event.type === 'room.joined' &&
              typeof event.payload?.participantId === 'string'
            ) {
              window.clearTimeout(timer);
              joined = true;
              retries = 0;
              setState('joined');
              setChannel(ws);
            } else if (event.type === 'room.error' && !joined) {
              invalidMessage();
            }
            if (joined)
              setRoom((previous) =>
                roomSnapshot(
                  previous,
                  event.type,
                  event.payload,
                  isDemoRoom(roomId),
                ),
              );
          } catch {
            invalidMessage();
          }
        };
        ws.onclose = ({ code }) => {
          window.clearTimeout(timer);
          joined = false;
          setChannel(null);
          if (signal.aborted) return;
          switch (code) {
            case 1000:
              setState('closed');
              break;
            case 4003:
              setState('forbidden');
              break;
            case 4009:
              setState('replaced');
              break;
            // 노쇼·중도 이탈이 확정되면 서버가 다시 받지 않으므로 재연결하지 않는다.
            case 4010:
              setState('noShow');
              break;
            case 4012:
              setState('closed');
              break;
            default:
              reconnect();
          }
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
      if (!socket) return;
      socket.onmessage = socket.onopen = socket.onclose = null;
      if (joined && socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ type: 'room.leave' }));
      socket.close();
    };
  }, [roomId]);

  return { state, room, channel: state === 'joined' ? channel : null };
}
