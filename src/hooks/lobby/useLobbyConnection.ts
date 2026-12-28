import { useEffect, useEffectEvent, useState } from 'react';
import { apiClient } from '@/apis/client';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import type { AvatarPosition } from '@/hooks/waiting-room/roomSnapshot';
import {
  createScreenAnchor,
  type ScreenAnchor,
} from '@/utils/space/screenAnchor';

type ConnectionState =
  | 'connecting'
  | 'joined'
  | 'reconnecting'
  | 'unavailable'
  | 'forbidden'
  | 'replaced'
  | 'closed'
  | 'login';

type Participant = { participantId: string; nickname: string; avatar: string };
export type LobbyMember = Participant & {
  anchor: ScreenAnchor;
  target: AvatarPosition | null;
};

function isParticipant(value: unknown): value is Participant {
  return (
    !!value &&
    typeof value === 'object' &&
    'participantId' in value &&
    typeof value.participantId === 'string' &&
    'nickname' in value &&
    typeof value.nickname === 'string' &&
    'avatar' in value &&
    typeof value.avatar === 'string'
  );
}

function isPosition(value: unknown): value is AvatarPosition {
  return (
    !!value &&
    typeof value === 'object' &&
    'participantId' in value &&
    typeof value.participantId === 'string' &&
    'x' in value &&
    typeof value.x === 'number' &&
    Math.abs(value.x) <= 100 &&
    'z' in value &&
    typeof value.z === 'number' &&
    Math.abs(value.z) <= 100 &&
    'yawRad' in value &&
    typeof value.yawRad === 'number' &&
    Math.abs(value.yawRad) <= 2 * Math.PI &&
    'pose' in value &&
    typeof value.pose === 'string'
  );
}

export function useLobbyConnection(
  enabled: boolean,
  invalidate: () => void,
  setOthers: (members: LobbyMember[]) => void,
  onEntry: (others: LobbyMember[]) => void,
) {
  const enter = useEffectEvent(onEntry);
  const [state, setState] = useState<ConnectionState>(
    enabled ? 'connecting' : 'closed',
  );
  const [channel, setChannel] = useState<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let retries = 0;
    let selfId = '';
    let firstEntry = true;
    let members = new Map<string, LobbyMember>();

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

    // 이동마다 로비를 다시 렌더링하지 않고 다음 프레임의 목표 좌표만 바꾼다.
    function move(position: AvatarPosition) {
      const member = members.get(position.participantId);
      if (!member) return;
      member.target = position;
      invalidate();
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
          try {
            const { type, payload } = JSON.parse(data);
            if (
              type === 'lobby.joined' &&
              typeof payload?.participantId === 'string' &&
              payload.participantId
            ) {
              selfId = payload.participantId;
              return;
            }
            if (!selfId) return;
            if (type === 'lobby.participants') {
              const list: unknown = payload?.participants;
              if (
                !Array.isArray(list) ||
                list.length > 10 ||
                !list.every(isParticipant)
              )
                return;
              const previous = members;
              members = new Map();
              for (const { participantId, nickname, avatar } of list) {
                if (participantId === selfId) continue;
                const old = previous.get(participantId);
                members.set(participantId, {
                  participantId,
                  nickname,
                  avatar,
                  anchor: old?.anchor ?? createScreenAnchor(),
                  target: old?.target ?? null,
                });
              }
              setOthers([...members.values()]);
            } else if (type === 'space.state') {
              const positions: unknown = payload?.avatars;
              if (!Array.isArray(positions) || !positions.every(isPosition))
                return;
              positions.forEach(move);
              if (firstEntry) enter([...members.values()]);
              firstEntry = false;
              window.clearTimeout(timer);
              retries = 0;
              setChannel(ws);
              setState('joined');
              invalidate();
            } else if (type === 'space.moved' && isPosition(payload))
              move(payload);
          } catch {
            ws.close(4000);
          }
        };
        ws.onclose = ({ code }) => {
          window.clearTimeout(timer);
          selfId = '';
          setChannel(null);
          members.clear();
          setOthers([]);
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
      setChannel(null);
      setState('closed');
      setOthers([]);
      if (!socket) return;
      socket.onmessage = socket.onclose = null;
      if (selfId && socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ type: 'lobby.leave' }));
      socket.close();
    };
  }, [enabled, invalidate, setOthers]);

  return { state, channel: state === 'joined' ? channel : null };
}
