import type { ReactNode } from 'react';
import RoomSymbols from '@/assets/icons/roomDialog.svg?react';
import * as styles from './RoomDialog.css';

type Label =
  | 'leave-title'
  | 'leave-description'
  | 'leave-continue'
  | 'leave-exit';

// 오프라인에서도 바로 표시하도록 최종 SVG의 각 요소를 함께 번들링한다.
export function RoomDialogPanel({ kind }: { kind: 'leave' }) {
  return (
    <>
      <RoomSymbols aria-hidden='true' className={styles.symbols} />
      <svg className={styles.panel} aria-hidden='true'>
        <use href={`#room-${kind}-panel`} width='100%' height='100%' />
      </svg>
    </>
  );
}

export function RoomDialogLabel({
  name,
  children,
}: {
  name: Label;
  children: ReactNode;
}) {
  return (
    <>
      <span className={styles.text}>{children}</span>
      <svg className={styles.art} aria-hidden='true'>
        <use href={`#room-${name}`} width='100%' height='100%' />
      </svg>
    </>
  );
}
