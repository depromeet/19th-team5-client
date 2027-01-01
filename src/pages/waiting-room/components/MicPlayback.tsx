import { useEffect, useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Pulse } from '@/components/common/Pulse';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import type { MicTestClip } from '@/hooks/waiting-room/useMicTestRecording';
import { formatTime } from '@/utils/formatTime';
import * as styles from './MicPlayback.css';
import { avatar } from './MicTestDialog.css';

export function MicPlayback({ clip }: { clip: MicTestClip }) {
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [state, setState] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [elapsedSeconds, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const durationSeconds = clip.duration;
  useEffect(() => {
    const url = URL.createObjectURL(clip.blob);
    const player = new Audio(url);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    player.addEventListener('playing', () => setState('playing'), options);
    player.addEventListener('pause', () => setState('ready'), options);
    player.addEventListener('ended', () => setState('ended'), options);
    player.addEventListener(
      'timeupdate',
      () => setElapsed(player.currentTime),
      options,
    );
    player.addEventListener('error', () => setFailed(true), options);
    setAudio(player);
    return () => {
      controller.abort();
      player.pause();
      player.removeAttribute('src');
      player.load();
      URL.revokeObjectURL(url);
    };
  }, [clip]);

  function toggle() {
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      audio.currentTime = 0;
      return;
    }
    setFailed(false);
    void audio.play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setFailed(true);
    });
  }
  const isPlaying = state === 'playing' && !failed;
  const progress =
    state === 'ended'
      ? 1
      : durationSeconds > 0
        ? Math.min(1, Math.max(0, elapsedSeconds / durationSeconds))
        : 0;

  return (
    <>
      <Avatar
        imageUrl={
          isPlaying
            ? '/images/boySpeaking.png'
            : getCharacterPortrait('interviewee', 'boy')
        }
        className={avatar}
        data-playback
      />
      <div className={styles.playback} data-state={state}>
        <div className={styles.player}>
          <button
            type='button'
            className={styles.control}
            aria-label={isPlaying ? '재생 정지' : '목소리 재생'}
            onClick={toggle}
          >
            <span
              className={isPlaying ? styles.stopIcon : styles.playIcon}
              aria-hidden='true'
            />
          </button>
          <span
            className={styles.track}
            role='progressbar'
            aria-label='목소리 재생 진행률'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <span
              className={styles.progress}
              style={{ width: `${progress * 100}%` }}
            />
          </span>
          <span className={styles.duration}>
            {formatTime(Math.ceil(durationSeconds))}
          </span>
        </div>
        {failed && (
          <span role='alert'>재생하지 못했어요. 다시 녹음해 주세요.</span>
        )}
        <div
          className={styles.waveform}
          data-visible={state !== 'ready'}
          aria-hidden='true'
        >
          {audio && <Pulse audio={audio} src={audio.src} variant='waveform' />}
        </div>
      </div>
    </>
  );
}
