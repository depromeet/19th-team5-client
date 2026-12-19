import { useState } from 'react';
import { useRoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';

export function useTutorialMic() {
  const [enabled, setEnabled] = useState(false);
  const { status, stream, isMuted, toggleMute, retry } = useRoomMicrophone({
    enabled,
  });

  return {
    on: enabled && status === 'live' && !isMuted,
    busy: enabled && status === 'requesting',
    failed: enabled && status !== 'requesting' && status !== 'live',
    stream,
    retry,
    toggle() {
      setEnabled(true);
      toggleMute();
    },
  };
}

export type TutorialMic = ReturnType<typeof useTutorialMic>;
