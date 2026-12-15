import {
  IconMicrophoneFill,
  IconMicrophoneSlashFill,
} from '@karrotmarket/react-monochrome-icon';
import { type ComponentPropsWithRef, useState } from 'react';
import * as styles from './MicButton.css';
import { Pulse } from './Pulse';

/** off: 꺼짐 · on: 켜짐(말하기 전) · speaking: 켜진 상태에서 목소리가 인식되는 동안 */
export type MicState = 'off' | 'on' | 'speaking';

export type MicButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'aria-pressed'
> & {
  on: boolean;
  /** 켜져 있을 때 넘기면 목소리를 감지해 speaking 상태로 바꾼다. */
  stream?: MediaStream | null;
  size?: 'dock' | 'sheet';
};

export function MicButton({
  on,
  stream,
  size = 'dock',
  type = 'button',
  className,
  ...props
}: MicButtonProps) {
  const input = on ? (stream ?? null) : null;
  const [speaking, setSpeaking] = useState(false);
  const [listenedInput, setListenedInput] = useState(input);
  // 마이크를 끄거나 스트림이 바뀌면 새 입력의 감지 결과를 기다린다.
  if (listenedInput !== input) {
    setListenedInput(input);
    setSpeaking(false);
  }
  const state: MicState = !on ? 'off' : input && speaking ? 'speaking' : 'on';

  return (
    <button
      type={type}
      aria-label='마이크'
      aria-pressed={on}
      data-state={state}
      data-size={size}
      className={[styles.button, className].filter(Boolean).join(' ')}
      {...props}
    >
      {state === 'off' && (
        <IconMicrophoneSlashFill
          className={styles.layer}
          size={24}
          aria-hidden='true'
        />
      )}
      {state === 'on' && (
        <IconMicrophoneFill
          className={styles.layer}
          size={24}
          aria-hidden='true'
        />
      )}
      {/* 말하기 전에도 음성을 감지해야 하므로 켜져 있는 동안 계속 그려 둔다. */}
      {input && (
        <span className={[styles.layer, styles.wave].join(' ')}>
          <Pulse key={input.id} stream={input} onSpeakingChange={setSpeaking} />
        </span>
      )}
    </button>
  );
}
