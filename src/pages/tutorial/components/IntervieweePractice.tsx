import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import { receivedQuestions } from '@/mocks/interview-room/questions';
import { StageCard } from '@/pages/interview-room/components/StageCard';
import * as room from '@/pages/waiting-room/components/LiveInterviewRoom.css';
import { interviewers, questionDisplayMs } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './IntervieweePractice.css';
import { PracticeDock } from './PracticeDock';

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
  const [card, setCard] = useState<'timed' | 'review' | 'hidden'>('timed');
  const reading = first && card === 'timed';
  const [speaking, setSpeaking] = useState<boolean | null>(null);
  const [input, setInput] = useState(mic.stream);
  // 장치가 바뀌면 발화 전 무음과 발화 후 무음을 다시 구분한다.
  if (input !== mic.stream) {
    setInput(mic.stream);
    setSpeaking(null);
  }
  useTutorialTimer(
    card === 'timed' ? questionDisplayMs : null,
    () => setCard('hidden'),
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

  function statusMessage() {
    if (mic.waitingMessage) return mic.waitingMessage;
    if (first) return '마이크가 켜졌어요';
    if (!mic.on) return '마이크를 켜고 답해주세요';
    if (speaking === null) return '목소리를 기다리고 있어요';
    return speaking ? '목소리가 들려요' : '2초 동안 조용하면 종료돼요';
  }
  return (
    <>
      {card !== 'hidden' && (
        <CoachMark
          open={reading && !paused}
          interviewRole='interviewee'
          placement='below'
          step={2}
          title='질문 카드를 잘 봐주세요'
          description='카드는 3초 뒤 사라져요. 질문을 읽고 기억해주세요.'
        >
          <StageCard
            variant='question'
            className={styles.card}
            captionSize='medium'
            caption={
              <span className={room.recipient}>
                면접관 {interviewers[question - 1].nickname}
                <IconArrowRightLine size={16} aria-hidden='true' /> 나에게 질문
                {card === 'timed' && ' · 3초 뒤 사라져요'}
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
        {(!first || mic.on || mic.busy) && (
          <Toast className={styles.hint} role='status'>
            <span>{statusMessage()}</span>
            {!first && mic.on && <span>마이크를 끄면 답변이 끝나요</span>}
          </Toast>
        )}
        <CoachMark
          open={first && !reading && !mic.on && !mic.busy && !paused}
          interviewRole='interviewee'
          placement='above'
          step={3}
          title='마이크를 켜보세요'
          description='첫 질문은 마이크 켜기만 연습해요. 마이크를 켜면 두 번째 질문으로 넘어가요.'
        >
          <PracticeDock
            mic={mic}
            question={question}
            guideMic={!paused && !reading}
            disabled={reading || (first && mic.on)}
            action={
              <Button
                variant='tinted'
                disabled={reading}
                aria-expanded={card !== 'hidden'}
                onClick={() => setCard(card === 'hidden' ? 'review' : 'hidden')}
              >
                {card === 'hidden' ? '질문 다시 보기' : '질문 닫기'}
              </Button>
            }
            onToggle={!first && mic.on ? onFinish : mic.toggle}
            onSpeakingChange={first ? undefined : setSpeaking}
          />
        </CoachMark>
      </div>
    </>
  );
}
