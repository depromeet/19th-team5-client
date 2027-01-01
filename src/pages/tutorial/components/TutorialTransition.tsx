import { Glyph } from '@/components/common/Glyph';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { InterviewRole } from '@/types/interview/interview';
import { useTutorialTimer } from '../useTutorialTimer';
import * as styles from './TutorialTransition.css';

export function TutorialTransition({
  role,
  stage,
  onComplete,
}: {
  role: InterviewRole;
  stage: 'toWaiting' | 'toInterview' | 'complete';
  onComplete?: () => void;
}) {
  const interviewee = role === 'interviewee';
  const transitions = {
    toWaiting: {
      icon: 'chair',
      text: interviewee
        ? '면접자 대기실에서 튜토리얼을 시작할게요'
        : '면접관 대기실에서 이어서 할게요',
    },
    toInterview: {
      icon: interviewee ? 'microphone' : 'questionCard',
      text: '면접장으로 이동할게요',
    },
    complete: {
      icon: 'trophy',
      text: `${roleLabels[role]} 플로우 완료!`,
    },
  } as const;
  const { icon, text } = transitions[stage];
  useTutorialTimer(onComplete ? 1500 : null, () => onComplete?.());
  const Root = onComplete ? 'main' : 'div';
  return (
    <Root className={styles.transition}>
      <div
        className={styles.content}
        data-timed={!!onComplete}
        data-role={role}
        data-stage={stage}
        role='status'
      >
        <Glyph name={icon} color='gradient' width={64} height={64} />
        {text}
      </div>
    </Root>
  );
}
