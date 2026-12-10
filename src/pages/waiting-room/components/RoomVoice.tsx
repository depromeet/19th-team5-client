import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import type { RoomParticipant } from '@/hooks/waiting-room/roomSnapshot';
import { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';

function RemoteAudio({ stream }: { stream: MediaStream }) {
  const [audio] = useState(() => new Audio());
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    let active = true;
    audio.srcObject = stream;
    void audio.play().catch(() => {
      if (active) setBlocked(true);
    });
    return () => {
      active = false;
      audio.srcObject = null;
    };
  }, [audio, stream]);
  return (
    <>
      {blocked && (
        <Button
          onClick={() =>
            void audio
              .play()
              .then(() => setBlocked(false))
              .catch(() => setBlocked(true))
          }
        >
          참가자 음성 재생
        </Button>
      )}
    </>
  );
}

const notices = {
  requesting: '마이크 권한을 확인하고 있어요.',
  connecting: '음성을 연결하고 있어요.',
  connected: '음성이 연결됐어요.',
  denied: '브라우저에서 마이크 사용을 허용해 주세요.',
  failed: '음성 연결을 확인해 주세요.',
};
export function RoomVoice({
  channel,
  participants,
}: {
  channel: WebSocket | null;
  participants: RoomParticipant[];
}) {
  const voice = useRoomVoice(channel);
  if (!channel) return null;
  return (
    <section aria-label='면접 음성'>
      {voice.enabled ? (
        <>
          <p>{notices[voice.state]}</p>
          {(voice.state === 'failed' || voice.state === 'denied') && (
            <Button onClick={voice.join}>음성 다시 연결</Button>
          )}
          {voice.state === 'connected' && (
            <Button aria-pressed={voice.muted} onClick={voice.toggleMute}>
              {voice.muted ? '음소거 해제' : '음소거'}
            </Button>
          )}
          <Button onClick={voice.leave}>음성 나가기</Button>
        </>
      ) : (
        <Button onClick={voice.join}>음성 참여</Button>
      )}
      {voice.enabled &&
        participants
          .filter((p) => voice.remoteMuted[p.participantId])
          .map((p) => <p key={p.participantId}>{p.nickname} · 음소거</p>)}
      {voice.streams.map((stream) => (
        <RemoteAudio key={stream.id} stream={stream} />
      ))}
    </section>
  );
}
