import type { ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { FloatingCard } from '@/components/common/FloatingCard';
import * as card from '@/components/common/FloatingCard.css';
import { Highlight } from '@/components/common/Highlight';
import { ProgressStepper } from '@/components/common/ProgressStepper';
import { Tag } from '@/components/common/Tag';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { InterviewRole } from '@/types/interview/interview';
import * as styles from './CoachMark.css';

type CoachMarkProps = {
  children: ReactNode;
  interviewRole: InterviewRole;
  open: boolean;
  step: 1 | 2 | 3;
  total?: 1 | 3;
  title: string;
  description: string;
  onNext?: () => void;
};

export function CoachMark({
  children,
  interviewRole,
  open,
  step,
  total = 3,
  title,
  description,
  onNext,
}: CoachMarkProps) {
  return (
    <Highlight
      open={open}
      padding={8}
      highlighterClassname={styles.dim}
      message={({ style }) => (
        <div
          inert={!open}
          className={styles.position}
          style={{
            marginLeft: style.marginLeft,
            marginRight: style.marginRight,
            justifyContent: style.textAlign,
          }}
        >
          <FloatingCard
            className={styles.coach}
            data-sheet={interviewRole === 'interviewer' && !onNext}
          >
            <div className={styles.row}>
              <Tag tone='violet'>{roleLabels[interviewRole]} 연습</Tag>
              <span aria-hidden='true'>
                {step} / {total}
              </span>
            </div>
            <h2 className={card.title}>{title}</h2>
            <p className={card.description}>{description}</p>
            <div className={styles.row}>
              <ProgressStepper total={total} current={step - 1} />
              {onNext && (
                <Button size='small' onClick={onNext}>
                  다음
                </Button>
              )}
            </div>
          </FloatingCard>
        </div>
      )}
    >
      {children}
    </Highlight>
  );
}
