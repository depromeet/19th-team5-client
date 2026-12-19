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
