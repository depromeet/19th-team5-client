import { useEffect, useEffectEvent, useState } from 'react';
import type { AvatarPosition } from '@/hooks/waiting-room/roomSnapshot';
import {
  createScreenAnchor,
  type ScreenAnchor,
} from '@/utils/space/screenAnchor';
import type { LobbyConnection, LobbyParticipant } from './lobbyConnection';

export type LobbyMember = LobbyParticipant & {
  anchor: ScreenAnchor;
  target: AvatarPosition | null;
};

/**
 * 같은 채널 회원의 아바타를 3D 장면에 반영한다.
 * 이동은 React 상태를 거치지 않고 다음 프레임의 목표 좌표만 바꾸며, 참가자가 바뀔 때만 목록을 다시 그린다.
 * 반환값은 이 장면이 마지막으로 처리한 입장 번호(`getGeneration`). 입장 위치를 고친 화면이 그려진 뒤에만
 * 내 위치를 보내도록, 위치 보정(onEntry)과 같은 렌더링에서 바뀐다.
 */
export function useLobbyAvatars(
  connection: LobbyConnection | null,
  invalidate: () => void,
  setOthers: (members: LobbyMember[]) => void,
  onEntry: (others: LobbyMember[]) => void,
) {
  const enter = useEffectEvent(onEntry);
  const [entered, setEntered] = useState(-1);

  useEffect(() => {
    if (!connection) return;
    let members = new Map<string, LobbyMember>();
    let firstEntry = true;

    function move(position: AvatarPosition) {
      const member = members.get(position.participantId);
      if (!member) return;
      member.target = position;
      invalidate();
    }

    // 참가자 목록이 위치보다 먼저 와야 하므로 구독 순서를 지킨다.
    const unsubscribers = [
      connection.subscribeState(() => {
        if (connection.getState() === 'joined' || members.size === 0) return;
        members = new Map();
        setOthers([]);
      }),
      connection.subscribe('lobby.participants', (list) => {
        const previous = members;
        members = new Map();
        for (const { participantId, nickname, avatar } of list) {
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
      }),
      connection.subscribe('space.state', (positions) => {
        positions.forEach(move);
        if (firstEntry) enter([...members.values()]);
        firstEntry = false;
        setEntered(connection.getGeneration());
        invalidate();
      }),
      connection.subscribe('space.moved', move),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      setOthers([]);
    };
  }, [connection, invalidate, setOthers]);

  return entered;
}
