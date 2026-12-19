import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { offlineAuth } from '@/apis/client';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ProgressStepper } from '@/components/common/ProgressStepper';
import * as s from '../LobbyPage.css';

const steps = [
  {
    title: '방향키로 이동해 보세요',
    description:
      '위쪽 방향키로 안내 데스크까지 걸어가 키오스크 앞에서 Space를 눌러 보세요.',
    selector: '',
  },
  {
    title: '면접방 예약',
    description: '참여할 역할과 시간대를 골라 면접을 예약하세요.',
    selector: 'header button:last-of-type',
  },
  {
    title: '예약한 면접 확인',
    description: offlineAuth
      ? '여기에서 다음 면접과 대기실 입장 시간을 확인하세요.'
      : '안내를 마치면 시계 버튼에서 다음 면접과 대기실 입장 시간을 볼 수 있어요.',
    selector: offlineAuth ? `.${s.upcoming}` : '[data-tour="interview"] button',
  },
  {
    title: '월드챗',
    description: '왼쪽 아래에서 월드 채팅과 공지 패널을 열 수 있어요.',
    selector: '[data-tour="chat"] button',
  },
];

type LobbyTutorialProps = {
  index: number;
  isNearKiosk: boolean;
  next: () => void;
  close: () => void;
};

export function LobbyTutorial({
  index,
  isNearKiosk,
  next,
  close,
}: LobbyTutorialProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { title, description, selector } = steps[index];
  const touch = navigator.maxTouchPoints > 0;
  const movement = index === 0;
  const isLast = index === steps.length - 1;
  const [position, setPosition] = useState<React.CSSProperties>({});

  // showModal이 첫 버튼(건너뛰기)에 준 포커스를 옮겨 Space를 이동 연습에 사용한다.
  useEffect(() => {
    dialog.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const target = selector && document.querySelector(selector);
    const card = dialog.current;
    if (!target || !card) return;
    const place = () => {
      const r = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = card;
      // 가로 화면에서 예약 카드 위아래가 좁으면 왼쪽에 안내를 띄운다.
      const beside =
        Math.max(r.top, innerHeight - r.bottom) < height + 20 &&
        r.left >= width + 20;
      const top = beside
        ? r.top
        : r.top > innerHeight / 2
          ? r.top - height - 16
          : r.bottom + 8;
      const left = beside ? r.left - width - 8 : r.left;
      setPosition({
        margin: 0,
        top: Math.max(12, Math.min(innerHeight - height - 12, top)),
        left: Math.max(12, Math.min(innerWidth - width - 12, left)),
      });
    };
    target.classList.add(s.tourTarget);
    target.scrollIntoView({ block: 'nearest' });
    place();
    const observer = new ResizeObserver(place);
    observer.observe(card);
    observer.observe(target);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      target.classList.remove(s.tourTarget);
      window.removeEventListener('resize', place);
    };
  }, [selector]);
  return (
    <Dialog
      ref={dialog}
      isOpen
      className={s.tour}
      data-movement={movement && !touch}
      style={position}
      onCancel={close}
      onKeyDown={(event) => {
        if (movement && event.key.startsWith('Arrow'))
          event.currentTarget.focus();
      }}
      closedby='closerequest'
    >
      <Dialog.Header>
        {movement && touch ? '로비를 둘러보세요' : title}
      </Dialog.Header>
      <Dialog.Description aria-live='polite'>
        {index + 1} / {steps.length} ·{' '}
        {movement && touch
          ? '상단의 면접방 예약으로 바로 예약할 수 있어요. 다음을 눌러 위치를 확인해 보세요.'
          : movement && isNearKiosk
            ? 'Space를 누르면 면접방 예약 안내로 넘어가요.'
            : description}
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
        <Button onClick={isLast ? close : next}>
          {isLast ? '시작하기' : '다음'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
