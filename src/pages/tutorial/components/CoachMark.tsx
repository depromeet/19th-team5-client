import type { ReactNode } from 'react';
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
  placement: 'timer' | 'document' | 'below' | 'above' | 'sheet' | 'questions';
  step: 1 | 2 | 3;
  total?: 1 | 3;
  title: string;
  description: string;
};

export function CoachMark({
  children,
  interviewRole,
  open,
  placement,
  step,
  total = 3,
  title,
  description,
}: CoachMarkProps) {
  return (
    <Highlight
      open={open}
      padding={8}
      highlighterClassname={
        placement === 'timer' ? styles.timerDim : styles.dim
      }
      messageYAlignment={
        placement === 'below' || placement === 'timer' ? 'bottom' : 'top'
      }
      messageXAlignment={placement === 'questions' ? 'left' : undefined}
      message={({ style }) => (
        <div
          className={styles.position}
          style={{
            marginLeft: style.marginLeft,
            marginRight: style.marginRight,
            justifyContent: style.textAlign,
          }}
        >
          <FloatingCard
            className={styles.coach}
            data-placement={placement}
            aria-label={`${roleLabels[interviewRole]} 연습 안내`}
          >
            <div className={styles.row}>
              <Tag tone='violet'>{roleLabels[interviewRole]} 연습</Tag>
              <span aria-hidden='true'>
                {step} / {total}
              </span>
            </div>
            <h2 className={card.title}>{title}</h2>
            <p className={card.description}>{description}</p>
            <ProgressStepper
              className={styles.progress}
              total={total}
              current={step - 1}
            />
          </FloatingCard>
        </div>
      )}
    >
      {children}
    </Highlight>
  );
}
