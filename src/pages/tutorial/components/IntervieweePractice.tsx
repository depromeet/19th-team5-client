import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Tag } from '@/components/common/Tag';
import { Toast } from '@/components/common/Toast';
import { receivedQuestions } from '@/mocks/interview-room/questions';
import { StageCard } from '@/pages/interview-room/components/StageCard';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import { questionDisplayMs } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './IntervieweePractice.css';
import { PracticeDock } from './PracticeDock';
import { notice } from './TutorialInterview.css';

export function IntervieweePractice({
  mic,
  question,
  paused,
  onSecond,
  onFinish,
}: {
  mic: TutorialMic;
  question: 1 | 2;
  paused: boolean;
  onSecond: () => void;
  onFinish: () => void;
}) {
  const first = question === 1;
  const [reading, setReading] = useState(true);
  const [speaking, setSpeaking] = useState<boolean | null>(null);
  const [input, setInput] = useState(mic.stream);
  // 장치가 바뀌면 발화 전 무음과 발화 후 무음을 다시 구분한다.
  if (input !== mic.stream) {
    setInput(mic.stream);
    setSpeaking(null);
  }
  useTutorialTimer(
    reading ? questionDisplayMs : null,
    () => setReading(false),
    paused,
  );
  useTutorialTimer(
    first && mic.on ? 500 : null,
    () => {
      mic.toggle();
      onSecond();
    },
    paused,
  );
  useTutorialTimer(
    !first && mic.on && speaking === false ? 2000 : null,
    onFinish,
    paused,
  );

  return (
    <>
      {!first && (
        <Toast className={notice} role='status' showsCheck>
          {mic.on
            ? '다 말하면 김대리가 연습을 마무리해요'
            : '이번엔 직접 면접을 진행해보세요'}
        </Toast>
      )}
      {reading && (
        <CoachMark
          open={first && !paused}
          interviewRole='interviewee'
          placement='question'
          onNext={() => setReading(false)}
          step={2}
          title='질문 카드를 잘 봐주세요'
          description={
            '카드는 3초 뒤 사라져요.\n질문을 잘 경청하고 답변해주세요.'
          }
        >
          <StageCard
            variant='question'
            className={styles.card}
            captionSize='medium'
            caption={
              <span className={styles.caption}>
                면접관 김대리
                <IconArrowRightLine size={16} aria-hidden='true' />
                <span>
                  <span className={room.myName}>나</span>에게 질문
                </span>
                {!first && (
                  <Tag className={styles.tag} tone='violet'>
                    3초 뒤 사라져요
                  </Tag>
                )}
              </span>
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
      <div className={styles.dock}>
        <CoachMark
          open={first && !reading && !mic.on && !mic.busy && !paused}
          interviewRole='interviewee'
          placement='mic'
          step={3}
          title='지금 마이크를 켜고 답해보세요'
          description={
            '마이크 버튼을 눌러주세요.\n면접관이 다음 질문으로 넘어갈 때까지\n성의껏 답해주세요.'
          }
        >
          <PracticeDock
            mic={mic}
            question={question}
            disabled={first && (reading || mic.on)}
            onToggle={!first && mic.on ? onFinish : mic.toggle}
            speaking={speaking === true}
            onSpeakingChange={first ? undefined : setSpeaking}
          />
        </CoachMark>
      </div>
    </>
  );
}
