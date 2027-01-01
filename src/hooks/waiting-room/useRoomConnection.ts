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

const closedStates = new Map<number, ConnectionState>([
  [1000, 'closed'],
  [4003, 'forbidden'],
  [4009, 'replaced'],
  [4010, 'noShow'],
  [4012, 'closed'],
]);
export const rejoinGraceMs = 5 * 60_000;
const entryRetryLimit = 3;
const entryTimeoutMs = 10_000;
const maxRetryDelay = 10_000;

export function useRoomConnection(
  roomId: string,
  free: boolean,
  scheduledStart?: number,
) {
  const [state, setState] = useState<ConnectionState>('connecting');
  const [room, setRoom] = useState(emptyRoom);
  const [channel, setChannel] = useState<WebSocket | null>(null);
  const [disconnectedAt, setDisconnectedAt] = useState<number | null>(null);
  const [restartVoice, setRestartVoice] = useState(false);
  const retryAction = useRef<() => void>(() => {});
  const leaveAction = useRef<() => void>(() => {});
  const isFreeRoom = useEffectEvent(() => free);

  // WAITING에서 연결 자원이 정리돼도 출석은 유지된다. 착석부터 새로 5분을 센다.
  const deadlineOf = (lostAt: number) => {
    if (free || isDemoRoom(roomId)) return null;
    if (room.interview?.stage === 'WAITING') {
      const seating = room.interview.endsAt ?? scheduledStart;
      return seating === undefined
        ? null
        : Math.max(lostAt, seating) + rejoinGraceMs;
    }
    return lostAt + rejoinGraceMs;
  };
  const getDeadline = useEffectEvent(deadlineOf);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let socket: WebSocket | undefined;
    let retryTimer: number | undefined;
    let handshakeTimer: number | undefined;
    let joined = false;
    let terminal = false;
    let checking = false;
    let retries = 0;
    let lostAt: number | null = null;
    let snapshot = emptyRoom;

    function stopRetrying(next: ConnectionState) {
      terminal = true;
      window.clearTimeout(retryTimer);
      window.clearTimeout(handshakeTimer);
      setDisconnectedAt(null);
      setChannel(null);
      setState(next);
    }

    function expired() {
      const deadline = lostAt === null ? null : getDeadline(lostAt);
      return deadline !== null && Date.now() >= deadline;
    }

    function reconnect() {
      checking = false;
      if (signal.aborted || terminal) return;
      if (expired() || (lostAt === null && retries >= entryRetryLimit)) {
        setState('unavailable');
        return;
      }
      setState('reconnecting');
      const delay =
        Math.min(1000 * 2 ** retries, maxRetryDelay) + Math.random() * 250;
      retries++;
      retryTimer = window.setTimeout(retryNow, delay);
    }

    // 수동 재시도와 online 이벤트는 다음 예약을 앞당긴다. 진행 중인 연결은 중복하지 않는다.
    function retryNow() {
      if (signal.aborted || terminal || retryTimer === undefined) return;
      window.clearTimeout(retryTimer);
      retryTimer = undefined;
      if (expired()) {
        setState('unavailable');
        return;
      }
      if (!navigator.onLine) {
        reconnect();
        return;
      }
      void connect();
    }

    function disconnected(code: number) {
      window.clearTimeout(handshakeTimer);
      if (signal.aborted) return;
      const end = closedStates.get(code);
      if (terminal || end) {
        stopRetrying(end ?? 'closed');
        return;
      }
      if (joined && lostAt === null) {
        lostAt = Date.now();
        setDisconnectedAt(lostAt);
      }
      joined = false;
      setChannel(null);
      if (code === 1001) setRestartVoice(true);
      reconnect();
    }

    function onOffline() {
      if (!socket || terminal || signal.aborted) return;
      // 끊어진 소켓의 close를 기다리는 동안에도 바로 현재 화면 위에 안내한다.
      const previous = socket;
      socket = undefined;
      previous.onmessage = previous.onopen = previous.onclose = null;
      previous.close(4000);
      disconnected(1006);
    }

    function stop(explicit: boolean) {
      if (signal.aborted) return;
      controller.abort();
      window.clearTimeout(retryTimer);
      window.clearTimeout(handshakeTimer);
      if (!socket) return;
      socket.onmessage = socket.onopen = socket.onclose = null;
      if (
        (explicit || terminal) &&
        joined &&
        socket.readyState === WebSocket.OPEN
      )
        socket.send(JSON.stringify({ type: 'room.leave' }));
      joined = false;
      socket.close();
    }

    async function connect() {
      if (signal.aborted || terminal || checking) return;
      checking = true;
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
        if (signal.aborted || terminal) return;
        if (!data.ticket) throw new Error('Missing room ticket');
        url.searchParams.set('ticket', data.ticket);
        const ws = new WebSocket(url);
        socket = ws;
        const restoring = lostAt !== null && !!snapshot.interview;
        let next = snapshot;
        let hasParticipants = false;
        let hasStage = false;
        handshakeTimer = window.setTimeout(
          () => ws.close(4000),
          entryTimeoutMs,
        );
        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'room.join',
              payload: { interviewId: roomId },
            }),
          );
        };
        ws.onmessage = ({ data }) => {
          if (ws !== socket || signal.aborted || terminal) return;
          try {
            const event = JSON.parse(data);
            const { type, payload } = event;
            if (
              type === 'room.joined' &&
              typeof payload?.participantId === 'string'
            ) {
              joined = true;
              setChannel(ws);
              if (!restoring) {
                // 최초 입장 응답 후에도 방 단계와 대기실의 본인 정보를 기다린다.
                window.clearTimeout(handshakeTimer);
                handshakeTimer = window.setTimeout(() => {
                  // 서버 응답 누락은 사용자가 확정한 퇴장이 아니다.
                  stop(false);
                  stopRetrying('unavailable');
                }, entryTimeoutMs);
              }
            } else if (type === 'room.error' && !joined) {
              ws.close(4000);
              return;
            }
            if (!joined) return;
            const previousParticipants = next.participants;
            next = roomSnapshot(
              next,
              type,
              payload,
              !isFreeRoom() && isDemoRoom(roomId),
            );
            if (
              type === 'room.participants' &&
              next.participants !== previousParticipants
            )
              hasParticipants = next.participants.some(
                (p) => p.participantId === next.selfId,
              );
            if (
              type === 'interview.state' &&
              isSeatedParticipantIds(payload?.seatedParticipantIds) &&
              [
                'WAITING',
                'SEATING',
                'INTERVIEWING',
                'CANCELED',
                'FINISHED',
              ].includes(payload?.stage)
            ) {
              hasStage = true;
              terminal =
                payload.stage === 'CANCELED' || payload.stage === 'FINISHED';
            }
            // room.joined만으로 이전 질문과 조작을 노출하지 않는다.
            if (restoring && !terminal && (!hasStage || !hasParticipants))
              return;
            if (
              hasStage &&
              (next.interview?.stage !== 'WAITING' || hasParticipants)
            )
              window.clearTimeout(handshakeTimer);
            checking = false;
            retries = 0;
            lostAt = null;
            setDisconnectedAt(null);
            setRestartVoice(false);
            setState('joined');
            snapshot = next;
            setRoom(snapshot);
          } catch {
            ws.close(4000);
          }
        };
        ws.onclose = ({ code }) => {
          if (ws !== socket) return;
          socket = undefined;
          disconnected(code);
        };
      } catch (error) {
        if (signal.aborted) return;
        const { status } = getApiErrorInfo(error);
        if (status === 401 || status === 403)
          stopRetrying(status === 401 ? 'login' : 'forbidden');
        else reconnect();
      }
    }

    retryAction.current = () => {
      if (!expired()) return retryNow();
      // 0초는 브라우저의 추정치다. 자동 시도만 멈추고 수동 확인은 서버에 맡긴다.
      if (signal.aborted || terminal || socket || checking) return;
      window.clearTimeout(retryTimer);
      retryTimer = undefined;
      void connect();
    };
    leaveAction.current = () => stop(true);
    window.addEventListener('online', retryNow);
    window.addEventListener('offline', onOffline);
    void connect();
    return () => {
      // 방 진입 안내에서 내 예약으로 나간 경우에도 이미 맺은 연결은 정리한다.
      stop(!snapshot.interview);
      window.removeEventListener('online', retryNow);
      window.removeEventListener('offline', onOffline);
      retryAction.current = () => {};
      leaveAction.current = () => {};
    };
  }, [roomId]);

  return {
    state,
    room,
    channel: state === 'joined' ? channel : null,
    signaling: restartVoice ? null : channel,
    restartVoice,
    disconnectedAt,
    rejoinDeadline: disconnectedAt === null ? null : deadlineOf(disconnectedAt),
    retryNow: () => retryAction.current(),
    leave: () => leaveAction.current(),
  };
}
