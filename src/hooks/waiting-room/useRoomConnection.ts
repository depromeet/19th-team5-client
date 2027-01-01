import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { apiClient } from '@/apis/client';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';

import { isDemoRoom } from '@/constants/demoRoom';
import {
  emptyRoom,
  isSeatedParticipantIds,
  roomSnapshot,
} from './roomSnapshot';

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

/** 서버가 끊긴 참가자의 자리를 지켜 주는 시간(5분 유예). 이 동안은 계속 다시 연결한다. */
export const rejoinGraceSeconds = 5 * 60;
/** 처음 입장할 때는 오래 기다리지 않고 몇 번만 다시 시도한다. */
const entryRetryLimit = 3;
const maxRetryDelay = 10_000;

export function useRoomConnection(roomId: string, free = false) {
  const isFreeRoom = useEffectEvent(() => free);
  const [state, setState] = useState<ConnectionState>('connecting');

  const reconnectNow = useRef<(() => void) | null>(null);
  const [room, setRoom] = useState(emptyRoom);
  const [channel, setChannel] = useState<WebSocket | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let joined = false;
    let canceled = false;
    let retries = 0;
    // 입장한 뒤 연결이 끊긴 시각. 이때부터 유예 시간 동안 다시 연결한다.
    let lostAt: number | null = null;

    const graceExpired = () =>
      lostAt !== null &&
      !isFreeRoom() &&
      Date.now() - lostAt >= rejoinGraceSeconds * 1000;

    function reconnect() {
      const canRetry =
        lostAt === null ? retries < entryRetryLimit : !graceExpired();
      if (!canRetry) {
        setState('unavailable');
        return;
      }
      setState('reconnecting');
      const delay =
        Math.min(1000 * 2 ** retries, maxRetryDelay) + Math.random() * 250;
      retries++;
      reconnectNow.current = () => {
        window.clearTimeout(timer);
        void connect();
      };
      timer = window.setTimeout(connect, delay);
    }

    async function connect() {
      reconnectNow.current = null;
      const { signal } = controller;
      if (signal.aborted) return;
      // 대기 중에 유예가 끝난 경우 수동 재시도도 새 소켓을 열지 않는다.
      if (graceExpired()) {
        setState('unavailable');
        return;
      }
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
              lostAt = null;
              setState('joined');
              setChannel(ws);
            } else if (event.type === 'room.error' && !joined) {
              invalidMessage();
            }
            if (joined) {
              if (
                event.type === 'interview.state' &&
                event.payload?.stage === 'CANCELED' &&
                isSeatedParticipantIds(event.payload.seatedParticipantIds)
              )
                canceled = true;
              const demo = !isFreeRoom() && isDemoRoom(roomId);
              setRoom((previous) =>
                roomSnapshot(previous, event.type, event.payload, demo),
              );
            }
          } catch {
            invalidMessage();
          }
        };
        ws.onclose = ({ code }) => {
          window.clearTimeout(timer);
          if (joined && lostAt === null) lostAt = Date.now();
          joined = false;
          setChannel(null);
          if (signal.aborted) return;
          // 취소가 확정된 방에는 다시 연결하지 않고 취소 안내를 유지한다.
          if (canceled) {
            setState('closed');
            return;
          }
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
      reconnectNow.current = null;
      controller.abort();
      window.clearTimeout(timer);
      if (!socket) return;
      socket.onmessage = socket.onopen = socket.onclose = null;
      if (joined && socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ type: 'room.leave' }));
      socket.close();
    };
  }, [roomId]);

  return {
    state,
    room,
    reconnectNow: () => reconnectNow.current?.(),
    channel: state === 'joined' ? channel : null,
  };
}
