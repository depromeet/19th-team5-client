import { useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Tag } from '@/components/common/Tag';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { InterviewRole } from '@/types/interview/interview';
import { portraits } from '../tutorialData';
import { action } from './ActionPulse.css';
import * as styles from './TutorialHub.css';

const flows = [
  { role: 'interviewee', detail: '대기실 → 질문 받고 마이크로 답하기' },
  {
    role: 'interviewer',
    detail: '대기실 → 질문 선택과 전송 → 면접 종료하기',
  },
] as const;

const messages = {
  interviewee: [
    '튜토리얼을 시작합니다',
    '연습용 프로필과 예시 서류로 봇과 면접을 연습해요.',
  ],
  interviewer: [
    '다음은 면접관이에요',
    '면접자 연습을 마쳤어요. 이번에는 예시 질문으로 면접관이 되어봐요.',
  ],
  complete: [
    '튜토리얼을 모두 마쳤어요!',
    '이제 진짜 면접을 예약해 볼까요? 튜토리얼은 로비에서 다시 할 수 있어요.',
  ],
  skip: [
    '튜토리얼을 모두 건너뛸까요?',
    '튜토리얼은 로비에서 언제든 다시 할 수 있어요.',
  ],
};

export function TutorialHub({
  role,
  onStart,
  onExit,
}: {
  role: InterviewRole | null;
  onStart: () => void;
  onExit: () => void;
}) {
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [title, description] =
    messages[confirmSkip ? 'skip' : (role ?? 'complete')];
  return (
    <Dialog
      key={title}
      isOpen
      className={styles.dialog}
      closedby='closerequest'
      onCancel={() => (role ? setConfirmSkip(!confirmSkip) : onExit())}
    >
      <Dialog.Header>
        {confirmSkip && role === 'interviewer'
          ? '남은 면접관 연습을 건너뛸까요?'
          : title}
      </Dialog.Header>
      <Dialog.Description>{description}</Dialog.Description>
      {!confirmSkip && (
        <Dialog.Body className={styles.flows}>
          {flows.map((flow) => {
            const current = flow.role === role;
            const done =
              !role || (role === 'interviewer' && flow.role === 'interviewee');
            return (
              <div
                key={flow.role}
                className={styles.flow}
                aria-current={current ? 'step' : undefined}
              >
                <Avatar
                  className={styles.avatar}
                  imageUrl={portraits[flow.role]}
                />
                <div className={styles.detail}>
                  <strong className={styles.title} data-done={done}>
                    {roleLabels[flow.role]} 플로우
                  </strong>
                  {flow.detail}
                </div>
                <Tag
                  tone={done ? 'good' : 'white'}
                  className={current ? styles.current : undefined}
                >
                  {done ? '완료' : '미완료'}
                </Tag>
              </div>
            );
          })}
        </Dialog.Body>
      )}
      <Dialog.Footer>
        {role && (
          <Button
            display='block'
            size='large'
            variant='secondary'
            onClick={() => setConfirmSkip(!confirmSkip)}
          >
            {confirmSkip ? '계속하기' : '전체 건너뛰기'}
          </Button>
        )}
        <Button
          display='block'
          size='large'
          variant='dark'
          className={confirmSkip ? undefined : action}
          ref={(button) => {
            if (!confirmSkip) button?.setAttribute('autofocus', '');
          }}
          onClick={role && !confirmSkip ? onStart : onExit}
        >
          {!role ? '로비 둘러보기' : confirmSkip ? '전체 건너뛰기' : '시작하기'}
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
