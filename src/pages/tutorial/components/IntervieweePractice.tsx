import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Tag } from '@/components/common/Tag';
import { Toast } from '@/components/common/Toast';
import { receivedQuestions } from '@/mocks/interview-room/questions';
import { StageCard } from '@/pages/interview-room/components/StageCard';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './IntervieweePractice.css';
import { PracticeDock } from './PracticeDock';
import { notice } from './TutorialInterview.css';

export function IntervieweePractice({
  mic,
  question,
  onSecond,
  onFinish,
}: {
  mic: TutorialMic;
  question: 1 | 2;
  onSecond: () => void;
  onFinish: () => void;
}) {
  const first = question === 1;
  const [showCard, setShowCard] = useState(true);
  const [speaking, setSpeaking] = useState<boolean | null>(null);
  const hideCard = () => setShowCard(false);

  useTutorialTimer(showCard ? 3000 : null, hideCard);
  // 첫 질문은 마이크를 켜는 동작까지 연습하고 두 번째는 직접 답한다.
  useTutorialTimer(first && mic.on ? 500 : null, () => {
    mic.toggle();
    onSecond();
    setShowCard(true);
  });
  useTutorialTimer(
    !first && mic.on && speaking === false ? 2000 : null,
    onFinish,
  );

  return (
    <>
      {!first && (
        <Toast showsCheck className={notice} role='status'>
          {mic.on
            ? speaking
              ? '목소리가 들려요'
              : '다 말하면 김대리가 연습을 마무리해요'
            : showCard
              ? '이번엔 직접 답해보세요'
              : '마이크를 켜고 답해주세요'}
        </Toast>
      )}
      {showCard && (
        <CoachMark
          open={first}
          interviewRole='interviewee'
          step={2}
          title='질문 카드를 잘 봐주세요'
          description='카드는 3초 뒤 사라져요. 질문을 잘 듣고 기억해주세요.'
          onNext={hideCard}
        >
          <StageCard
            variant='question'
            className={styles.card}
            captionSize='medium'
            caption={
              <>
                <span className={room.recipient}>
                  면접관 김대리{' '}
                  <IconArrowRightLine size={16} aria-hidden='true' /> 나에게
                  질문
                </span>
                {!first && (
                  <Tag tone='violet' className={styles.tag}>
                    3초 뒤 사라져요
                  </Tag>
                )}
              </>
            }
            title={
              <span className={styles.question}>
                {first
                  ? receivedQuestions.common.text
                  : '최근에 크게 의견이 달랐던 적이 있나요?'}
              </span>
            }
          />
        </CoachMark>
      )}
      <CoachMark
        open={first && !showCard}
        interviewRole='interviewee'
        step={3}
        title='마이크를 켜고 답해주세요'
        description='마이크 버튼을 눌러주세요. 면접관이 다음 질문으로 넘어갈 때까지 성의껏 답해주세요.'
      >
        <div className={room.dock}>
          <PracticeDock
            mic={mic}
            question={question}
            disabled={showCard || (first && mic.on)}
            onToggle={!first && mic.on ? onFinish : mic.toggle}
            onSpeakingChange={first ? undefined : setSpeaking}
          />
        </div>
      </CoachMark>
    </>
  );
}
