import {
  IconMicrophoneFill,
  IconMicrophoneSlashFill,
} from '@karrotmarket/react-monochrome-icon';
import { type ComponentPropsWithRef, useState } from 'react';
import * as styles from './MicButton.css';
import { Pulse } from './Pulse';

export type MicButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'aria-pressed'
> & {
  on: boolean;
  stream?: MediaStream | null;
  size?: 'dock' | 'sheet';
};

function LiveMicIcon({ stream }: { stream: MediaStream }) {
  const [speaking, setSpeaking] = useState(false);
  return (
    <span
      aria-hidden='true'
      className={styles.liveIcon}
      data-speaking={speaking}
    >
      {!speaking && (
        <IconMicrophoneFill className={styles.microphone} size={24} />
      )}
      <span className={styles.wave}>
        <Pulse stream={stream} onSpeakingChange={setSpeaking} />
      </span>
    </span>
  );
}

export function MicButton({
  on,
  stream,
  size = 'dock',
  type = 'button',
  className,
  ...props
}: MicButtonProps) {
  return (
    <button
      type={type}
      aria-label='마이크'
      aria-pressed={on}
      data-size={size}
      className={[styles.button, className].filter(Boolean).join(' ')}
      {...props}
    >
      {!on ? (
        <IconMicrophoneSlashFill size={24} aria-hidden='true' />
      ) : stream ? (
        <LiveMicIcon key={stream.id} stream={stream} />
      ) : (
        <IconMicrophoneFill size={24} aria-hidden='true' />
      )}
    </button>
  );
}
