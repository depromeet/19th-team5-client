import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import type { InterviewRole } from '@/types/interview/interview';
import * as styles from './WaitingRoomOnboarding.css';

const interviewerSteps = [
  {
    title: '대기실에 입장했어요',
    illustration: '/images/interviewerArrival.webp',
    description: '15분간 대기하면서 면접을 준비해요',
  },
  {
    title: '사전 작성된 질문지를 확인해요',
    illustration: '/images/interviewerSheet.webp',
    description: '어떤 질문을 할지 미리 고민해보세요',
  },
  {
    title: '면접이 시작되면 질문을 골라요',
    illustration: '/images/interviewerQuestion.webp',
    description: '30분간 면접을 진행해요',
  },
  {
    title: '면접을 마치면 면접권을 1장 받아요',
    illustration: '/images/interviewerReward.webp',
    description: '받은 면접권으로 다음 면접을 예약할 수 있어요',
  },
] as const;

const intervieweeSteps = [
  { ...interviewerSteps[0], illustration: '/images/intervieweeArrival.webp' },
  {
    title: '면접 도우미와 면접 연습을 할 수 있어요',
    description: 'Space를 눌러 면접 도우미에게 말을 걸어보세요',
    illustration: '/images/intervieweePractice.webp',
  },
  {
    title: '면접이 시작되면 자리에 앉아요',
    description: '30분간 면접이 진행돼요',
    illustration: '/images/intervieweeSeat.webp',
  },
  {
    title: '면접이 끝나면 결과표를 받아요',
    description: '마이페이지에서 언제든 다시 볼 수 있어요',
    illustration: '/images/intervieweeResult.webp',
  },
] as const;

export function WaitingRoomOnboarding({
  role,
  onClose,
}: {
  role: InterviewRole;
  onClose: () => void;
}) {
  const steps = role === 'interviewer' ? interviewerSteps : intervieweeSteps;
  const [index, setIndex] = useState(0);
  const step = steps[index];
  return (
    <Dialog
      isOpen
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onClose}
    >
      <IconButton
        size='large'
        className={styles.close}
        aria-label='대기실 안내 닫기'
        onClick={onClose}
      >
        <IconXmarkLine />
      </IconButton>
      <div className={styles.card}>
        <Dialog.Header className={styles.centered} aria-live='polite'>
          {step.title}
        </Dialog.Header>
        <Dialog.Description className={styles.centered}>
          {step.description}
        </Dialog.Description>
        <Dialog.Body>
          <img
            className={styles.visual}
            src={step.illustration}
            alt=''
            width={536}
            height={282}
          />
          <div className={styles.dots} aria-hidden='true'>
            {steps.map((item, n) => (
              <span key={item.title} data-current={n === index} />
            ))}
          </div>
        </Dialog.Body>
        <Dialog.Footer>
          {index > 0 && (
            <Button
              variant='secondary'
              size='large'
              display='block'
              onClick={() => setIndex((n) => n - 1)}
            >
              이전
            </Button>
          )}
          <Button
            variant='dark'
            size='large'
            display='block'
            onClick={() =>
              index === steps.length - 1 ? onClose() : setIndex((n) => n + 1)
            }
          >
            {index === steps.length - 1 ? '대기실 둘러보기' : '다음'}
          </Button>
        </Dialog.Footer>
      </div>
    </Dialog>
  );
}
