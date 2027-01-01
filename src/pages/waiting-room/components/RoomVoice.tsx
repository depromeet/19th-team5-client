import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import { multiline } from '@/components/common/Toast.css';
import type { RoomParticipant } from '@/hooks/waiting-room/roomSnapshot';
import type { useRoomVoice } from '@/hooks/waiting-room/useRoomVoice';
import * as styles from './RoomVoice.css';

/** 면접 음성 연결 상태와 조작. 대기실 화면과 면접자 면접방 HUD가 함께 쓰도록 상위에서 한 번만 연결한다. */
export type RoomVoiceState = ReturnType<typeof useRoomVoice>;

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

/**
 * 면접 음성. controls는 참여·음소거·나가기·다시 연결 버튼을 모두 보여준다.
 * hud는 면접자 면접방에서 쓰며, 조작은 하단 독의 마이크 버튼이 맡고 여기서는 상태 문구만 보여준다.
 * 두 방식 모두 다른 사람 목소리는 같은 자리에서 재생한다.
 */
export function RoomVoice({
  voice,
  channel,
  participants,
  aboveSheet,
  variant = 'controls',
}: {
  voice: RoomVoiceState;
  channel: WebSocket | null;
  participants: RoomParticipant[];
  aboveSheet?: boolean;
  variant?: 'controls' | 'hud' | 'inline';
}) {
  if (!channel) return null;
  const failed =
    voice.enabled && (voice.state === 'failed' || voice.state === 'denied');
  const notice = voice.enabled
    ? voice.state !== 'connected' && notices[voice.state]
    : '마이크 버튼을 누르면 음성에 참여해요.';
  return (
    <section
      aria-label='면접 음성'
      data-above-sheet={aboveSheet}
      className={
        variant === 'hud'
          ? styles.hud
          : variant === 'inline'
            ? styles.inline
            : undefined
      }
    >
      {failed && (
        <Toast role='alert' className={multiline}>
          {notices[voice.state]}
        </Toast>
      )}
      {variant === 'controls' &&
        (voice.enabled ? (
          <>
            {failed ? (
              <Button onClick={() => voice.join()}>음성 다시 연결</Button>
            ) : (
              <p>{notices[voice.state]}</p>
            )}
            {voice.state === 'connected' && (
              <Button aria-pressed={voice.muted} onClick={voice.toggleMute}>
                {voice.muted ? '음소거 해제' : '음소거'}
              </Button>
            )}
            <Button onClick={voice.leave}>음성 나가기</Button>
          </>
        ) : (
          <Button onClick={() => voice.join()}>음성 참여</Button>
        ))}
      {variant === 'controls' &&
        voice.enabled &&
        participants
          .filter((p) => voice.remoteMuted[p.participantId])
          .map((p) => <p key={p.participantId}>{p.nickname} · 음소거</p>)}
      {variant !== 'controls' && !failed && notice && (
        <p className={styles.notice} role='status'>
          {notice}
        </p>
      )}
      {voice.streams.map((stream) => (
        <RemoteAudio key={stream.id} stream={stream} />
      ))}
    </section>
  );
}
