import { useLayoutEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ProgressStepper } from '@/components/common/ProgressStepper';
import * as s from '../LobbyPage.css';

const steps = [
  {
    title: '방향키로 이동해 보세요',
    description: '방향키로 걸어가고 키오스크 앞에서 Space를 눌러 보세요.',
    selector: '',
  },
  {
    title: '면접방 예약',
    description: '참여할 역할과 시간대를 골라 면접을 예약하세요.',
    selector: 'header button:last-of-type',
  },
  {
    title: '예약한 면접 확인',
    description: '시계 버튼을 눌러 다음 면접과 대기실 입장 시간을 확인하세요.',
    selector: '[data-tour="interview"] button',
  },
  {
    title: '월드챗',
    description: '왼쪽 아래에서 월드 채팅과 공지 패널을 열 수 있어요.',
    selector: '[data-tour="chat"] button',
  },
];
export function LobbyTour({ close }: { close: () => void }) {
  const [index, setIndex] = useState(0);
  const { title, description, selector } = steps[index];
  const isLast = index === steps.length - 1;
  const [position, setPosition] = useState<React.CSSProperties>({});
  useLayoutEffect(() => {
    if (!selector) {
      setPosition({});
      return;
    }
    const target = document.querySelector(selector);
    if (!target) return;
    const place = () => {
      const r = target.getBoundingClientRect();
      const top =
        r.top > innerHeight / 2 ? Math.max(12, r.top - 220) : r.bottom + 8;
      setPosition({
        margin: 0,
        top,
        left: Math.max(12, Math.min(innerWidth - 342, r.left)),
      });
    };
    target.classList.add(s.tourTarget);
    place();
    window.addEventListener('resize', place);
    return () => {
      target.classList.remove(s.tourTarget);
      window.removeEventListener('resize', place);
    };
  }, [selector]);
  return (
    <Dialog
      isOpen
      className={s.tour}
      style={position}
      onCancel={close}
      closedby='closerequest'
    >
      <Dialog.Header>{title}</Dialog.Header>
      <Dialog.Description>
        {index + 1} / {steps.length} · {description}
      </Dialog.Description>
      <Dialog.Footer className={s.tourFooter}>
        <ProgressStepper
          className={s.tourStepper}
          total={steps.length}
          current={index}
        />
        {!isLast && (
          <Button variant='ghost' onClick={close}>
            건너뛰기
          </Button>
        )}
        <Button onClick={() => (isLast ? close() : setIndex(index + 1))}>
          {isLast ? '시작하기' : '다음'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
