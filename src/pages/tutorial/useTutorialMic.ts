import { useState } from 'react';
import { useRoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';

export function useTutorialMic() {
  const [enabled, setEnabled] = useState(false);
  const { status, stream, isMuted, toggleMute, retry } = useRoomMicrophone({
    enabled,
  });

  const busy = enabled && status === 'requesting';
  return {
    on: enabled && status === 'live' && !isMuted,
    waitingMessage: busy
      ? '마이크 연결 중이에요. 브라우저의 마이크 권한을 확인해주세요.'
      : null,
    busy,
    failure:
      enabled && status !== 'requesting' && status !== 'live'
        ? status
        : undefined,
    stream: enabled ? stream : null,
    retry,
    stop() {
      setEnabled(false);
      if (!isMuted) toggleMute();
    },
    toggle() {
      setEnabled(true);
      toggleMute();
    },
  };
}

export type TutorialMic = ReturnType<typeof useTutorialMic>;
