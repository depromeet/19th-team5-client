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

const cornerRadii = {
  timer: 34,
  document: 24,
  npc: 12,
  seat: 16,
  question: 24,
  mic: 36,
  candidates: 12,
  questions: 16,
  send: 36,
  read: 36,
  end: 24,
};

type CoachMarkProps = {
  children: ReactNode;
  interviewRole: InterviewRole;
  open: boolean;
  placement: keyof typeof cornerRadii;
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
  placement,
  step,
  total = 3,
  title,
  description,
  onNext,
}: CoachMarkProps) {
  const questions = placement === 'questions';
  const below = ['timer', 'npc', 'seat', 'question'].includes(placement);
  return (
    <Highlight
      open={open}
      padding={8}
      cornerRadius={cornerRadii[placement]}
      highlighterClassname={styles.dim}
      messageYAlignment={below ? 'bottom' : 'top'}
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
            inert={!open}
            aria-hidden={!open}
            data-placement={placement}
            style={{
              left: `clamp(12px, ${anchor} + var(--coach-offset), 100% - 372px)`,
            }}
            aria-label={`${roleLabels[interviewRole]} 연습 안내`}
          >
            <div className={styles.row}>
              <Tag tone='violet'>{roleLabels[interviewRole]} 튜토리얼</Tag>
              <span aria-hidden='true'>
                {step} / {total}
              </span>
            </div>
            <h2 className={card.title}>{title}</h2>
            <p className={card.description}>{description}</p>
            <div className={styles.row}>
              <ProgressStepper total={total} current={step - 1} />
              {onNext && (
                <Button size='small' className={styles.next} onClick={onNext}>
                  다음
                </Button>
              )}
            </div>
          </FloatingCard>
        );
      }}
    >
      {children}
    </Highlight>
  );
}
