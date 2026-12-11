import { formatTime } from '@/utils/formatTime';
import * as styles from './MicPlayback.css';

export type MicPlaybackProps = {
  state: 'ready' | 'playing' | 'ended';
  elapsedSeconds: number;
  durationSeconds: number;
  onToggle: () => void;
};

const waveform = [
  4, 8, 12, 7, 15, 10, 16, 8, 12, 6, 10, 5, 8, 4, 6, 3, 4, 3, 3, 3, 3, 3, 3, 3,
].map((height, position) => ({ id: `bar-${position}`, height }));

/** 녹음 파일을 다루지 않는 재생 컨트롤 표시용 컴포넌트. */
export function MicPlayback({
  state,
  elapsedSeconds,
  durationSeconds,
  onToggle,
}: MicPlaybackProps) {
  const isPlaying = state === 'playing';
  const progress =
    durationSeconds > 0
      ? Math.min(1, Math.max(0, elapsedSeconds / durationSeconds))
      : 0;

  return (
    <div className={styles.playback}>
      <div className={styles.player}>
        <button
          type='button'
          className={styles.control}
          aria-label={isPlaying ? '재생 정지' : '목소리 재생'}
          onClick={onToggle}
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
        <span className={styles.duration}>{formatTime(durationSeconds)}</span>
      </div>
      <div
        className={styles.waveform}
        data-visible={state !== 'ready'}
        aria-hidden='true'
      >
        {waveform.map(({ id, height }, index) => (
          <span
            key={id}
            className={styles.bar}
            data-active={index / waveform.length < progress}
            style={{ height }}
          />
        ))}
      </div>
    </div>
  );
}
