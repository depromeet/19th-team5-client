import { useLayoutEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { FloatingCard } from '@/components/common/FloatingCard';
import { filledButton } from '@/components/common/GNB.css';
import { ProgressStepper } from '@/components/common/ProgressStepper';
import { Tag } from '@/components/common/Tag';
import * as lobby from '../LobbyPage.css';
import * as styles from './LobbyTutorial.css';

const steps = [
  {
    title: '방향키로 이동해 보세요',
    description:
      '캐릭터를 움직이다가 사람이나 오브젝트 가까이에서 스페이스바를 누르면 상호작용할 수 있어요.',
    target: null,
  },
  {
    title: '면접방 예약',
    description: '원하는 시간의 면접방을 찾아\n바로 예약할 수 있어요.',
    target: filledButton,
  },
  {
    title: '예약한 면접 확인',
    description:
      '예약한 면접은 여기서 바로 확인하고, 시간이 되면 대기실로 입장할 수 있어요.',
    target: lobby.clock,
  },
  {
    title: '월드챗',
    description: '로비에 있는 사람들과 대화하고\n전체 공지를 확인할 수 있어요.',
    target: lobby.worldChat,
  },
];

function MovementKeys() {
  return (
    <div className={styles.keys} aria-hidden='true'>
      <div>
        <div className={styles.arrows}>
          <kbd>↑</kbd>
          <kbd>←</kbd>
          <kbd>↓</kbd>
          <kbd>→</kbd>
        </div>
        이동
      </div>
      <div>
        <kbd>Space</kbd>
        상호작용
      </div>
    </div>
  );
}

// 실제 버튼을 비춰 주되, 안내 중 포커스와 조작은 모달 안에 둔다.
function useTargetBounds(target: string | null) {
  const [bounds, setBounds] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    const element = target && document.querySelector(`.${target}`);
    if (!element) return;
    const measure = () => setBounds(element.getBoundingClientRect());
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [target]);
  return bounds;
}

export function LobbyTutorial({ close }: { close: () => void }) {
  const [index, setIndex] = useState(0);
  const { title, description, target } = steps[index];
  const last = index === steps.length - 1;
  const bounds = useTargetBounds(target);
  const below = target === filledButton;
  const anchor =
    bounds && (last ? bounds.left + 34 : bounds.left + bounds.width / 2);
  const position =
    bounds && anchor !== null
      ? {
          left: `clamp(12px, ${anchor - (last ? 34 : 326)}px, 100% - 372px)`,
          ...(below
            ? {
                top: bounds.bottom + 30,
                maxHeight: `calc(100% - ${bounds.bottom + 38}px)`,
              }
            : {
                bottom: `calc(100% - ${bounds.top - 30}px)`,
                maxHeight: bounds.top - 38,
              }),
        }
      : undefined;

  return (
    <Dialog
      isOpen
      className={styles.overlay}
      closedby='closerequest'
      onCancel={close}
    >
      {bounds && anchor !== null && (
        <>
          <div
            aria-hidden='true'
            className={styles.spot}
            style={{
              left: bounds.left - 8,
              top: bounds.top - 8,
              width: bounds.width + 16,
              height: bounds.height + 16,
            }}
          />
          <div
            aria-hidden='true'
            className={styles.pointer}
            data-below={below}
            style={{
              left: anchor,
              top: below ? bounds.bottom + 22 : bounds.top - 30,
            }}
          />
        </>
      )}
      <FloatingCard className={styles.card} style={position}>
        <div className={styles.row}>
          <Tag tone='violet'>로비 둘러보기</Tag>
          <span aria-hidden='true'>
            {index + 1} / {steps.length}
          </span>
        </div>
        <Dialog.Header aria-live='polite'>{title}</Dialog.Header>
        <Dialog.Description>{description}</Dialog.Description>
        {!target && <MovementKeys />}
        <Dialog.Footer className={styles.row}>
          <ProgressStepper total={steps.length} current={index} />
          {!last && (
            <Button size='small' variant='ghost' onClick={close}>
              건너뛰기
            </Button>
          )}
          <Button
            size='small'
            className={styles.next}
            onClick={last ? close : () => setIndex(index + 1)}
          >
            {last ? '시작하기' : '다음'}
          </Button>
        </Dialog.Footer>
      </FloatingCard>
    </Dialog>
  );
}
