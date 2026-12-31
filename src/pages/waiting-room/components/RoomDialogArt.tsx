import type { ReactNode } from 'react';
import RoomSymbols from '@/assets/icons/roomDialog.svg?react';
import * as styles from './RoomDialog.css';

type Label =
  | 'lost-title'
  | 'lost-description'
  | 'lost-exit'
  | 'lost-retry'
  | 'leave-title'
  | 'leave-description'
  | 'leave-continue'
  | 'leave-exit';

// 오프라인에서도 바로 표시하도록 최종 SVG의 각 요소를 함께 번들링한다.
export function RoomDialogPanel({ kind }: { kind: 'lost' | 'leave' }) {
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

// 시안의 숫자 자리만 실제 잔여 시간에 맞춰 갱신한다. 접근성 정보는 time 요소에 둔다.
export function CountdownArt({ clock }: { clock: string }) {
  return (
    <svg className={styles.art} viewBox='0 0 536 68' aria-hidden='true'>
      <use href='#room-countdown' width='536' height='68' />
      <use
        href={`#room-digit-${clock[0]}`}
        x='461.33'
        y='27'
        width='12'
        height='16'
      />
      <use
        href={`#room-digit-${clock[2]}`}
        x='473.87'
        y='27'
        width='12'
        height='16'
      />
      <use
        href={`#room-digit-${clock[3] === '0' ? 'last-zero' : clock[3]}`}
        x='482.78'
        y='27'
        width='12'
        height='16'
      />
    </svg>
  );
}
