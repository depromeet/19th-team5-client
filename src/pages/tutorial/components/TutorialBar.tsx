import {
  IconCheckmarkLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { InterviewRole } from '@/types/interview/interview';
import { portraits } from '../tutorialData';
import * as styles from './TutorialBar.css';

const steps = ['대기실', '질문 1', '질문 2'];
const interviewerSteps = [...steps, '조기 종료'];

export function TutorialBar({
  role,
  current,
  onSkip,
}: {
  role: InterviewRole;
  current: 0 | 1 | 2 | 3;
  onSkip: () => void;
}) {
  return (
    <header className={styles.bar}>
      <Avatar className={styles.avatar} imageUrl={portraits[role]} />
      <h1 className={styles.role}>{roleLabels[role]} 플로우</h1>
      <ol className={styles.steps} aria-label='연습 진행 단계'>
        {(role === 'interviewer' ? interviewerSteps : steps).map(
          (label, index) => (
            <li
              key={label}
              className={styles.step}
              aria-current={index === current ? 'step' : undefined}
            >
              {index > 0 && (
                <IconChevronRightLine size={16} aria-hidden='true' />
              )}
              {index < current && (
                <IconCheckmarkLine size={14} aria-label='완료' role='img' />
              )}
              {label}
            </li>
          ),
        )}
      </ol>
      <Button variant='secondary' size='small' onClick={onSkip}>
        연습 중단
      </Button>
    </header>
  );
}
