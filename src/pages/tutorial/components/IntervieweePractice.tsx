import { IconArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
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
  const [card, setCard] = useState<'example' | 'timed' | 'review' | 'hidden'>(
    'example',
  );
  // 입력 전의 무음(null)과 말한 뒤의 무음(false)을 구분한다.
  const [speaking, setSpeaking] = useState<boolean | null>(null);
  const [input, setInput] = useState(mic.stream);
  // 새 장치에서 직접 발화하기 전에는 이전 입력의 무음으로 답변을 끝내지 않는다.
  if (input !== mic.stream) {
    setInput(mic.stream);
    setSpeaking(null);
  }
  const hideCard = () => setCard('hidden');

  useTutorialTimer(card === 'timed' ? 3000 : null, hideCard);
  // 첫 질문은 마이크를 켜는 동작까지 연습하고 두 번째는 직접 답한다.
  useTutorialTimer(first && mic.on ? 500 : null, () => {
    mic.toggle();
    onSecond();
    setCard('timed');
  });
  useTutorialTimer(
    !first && mic.on && speaking === false ? 2000 : null,
    onFinish,
  );

  return (
    <>
      {!first && (
        <Toast showsCheck className={notice} role='status'>
          {!mic.on
            ? '마이크를 켜고 답해주세요'
            : speaking === null
              ? '목소리를 기다리고 있어요'
              : speaking
                ? '목소리가 들려요'
                : '2초 동안 조용하면 종료돼요'}
        </Toast>
      )}
      {card !== 'hidden' && (
        <CoachMark
          open={first}
          interviewRole='interviewee'
          step={2}
          title='질문 카드를 잘 봐주세요'
          description='실제 면접에서는 질문 카드가 3초 뒤 사라져요. 지금은 예시를 읽고 다음을 눌러주세요.'
          onNext={hideCard}
        >
          <StageCard
            variant='question'
            className={first ? styles.card : styles.followUp}
            captionSize='medium'
            caption={
              <>
                <span className={room.recipient}>
                  면접관 김대리{' '}
                  <IconArrowRightLine size={16} aria-hidden='true' /> 나에게
                  질문
                </span>
                {card === 'timed' && (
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
        open={first && card === 'hidden'}
        interviewRole='interviewee'
        step={3}
        title='마이크를 켜보세요'
        description='첫 질문은 마이크 켜기만 연습해요. 마이크를 켜면 두 번째 질문으로 넘어가요.'
      >
        <div className={styles.dock}>
          {!first && mic.on && (
            <span className={styles.endHint}>마이크를 끄면 답변이 끝나요</span>
          )}
          <PracticeDock
            mic={mic}
            question={question}
            disabled={card === 'example'}
            action={
              !first && (
                <Button
                  variant='tinted'
                  aria-expanded={card !== 'hidden'}
                  onClick={
                    card === 'hidden' ? () => setCard('review') : hideCard
                  }
                >
                  {card === 'hidden' ? '질문 다시 보기' : '질문 닫기'}
                </Button>
              )
            }
            onToggle={!first && mic.on ? onFinish : mic.toggle}
            onSpeakingChange={first ? undefined : setSpeaking}
          />
        </div>
      </CoachMark>
    </>
  );
}
