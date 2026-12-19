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
  placement:
    | 'timer'
    | 'document'
    | 'below'
    | 'above'
    | 'candidates'
    | 'questions'
    | 'send'
    | 'end';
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
  const questions = placement === 'questions';
  return (
    <Highlight
      open={open}
      padding={8}
      highlighterClassname={styles.dim}
      messageYAlignment={
        placement === 'below' || placement === 'timer' ? 'bottom' : 'top'
      }
      messageXAlignment={questions ? 'left' : 'center'}
      message={({ style }) => {
        // Highlight의 좌우 여백 차이로 강조 대상의 중심을 따라간다.
        const offset =
          (Number(style.marginLeft) - Number(style.marginRight)) / 2;
        const anchor = questions
          ? `${style.marginLeft}px`
          : `calc(50% + ${offset}px)`;
        return (
          <FloatingCard
            className={styles.coach}
            data-placement={placement}
            style={{
              left: `clamp(12px, ${anchor} + var(--coach-offset), 100% - 372px)`,
            }}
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
            <ProgressStepper total={total} current={step - 1} />
          </FloatingCard>
        );
      }}
    >
      {children}
    </Highlight>
  );
}
