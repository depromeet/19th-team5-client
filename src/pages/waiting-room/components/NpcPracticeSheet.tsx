import {
  IconArrowClockwiseCircularLine,
  IconChevronLeftLine,
  IconChevronRightLine,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useEffect, useEffectEvent, useId, useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import { Timer } from '@/components/common/Timer';
import { usePracticeCountdown } from '@/hooks/waiting-room/usePracticeCountdown';
import type { Npc, NpcQuestion } from '@/types/waiting-room/npc';
import * as styles from './NpcPracticeSheet.css';

type NpcPracticeSheetProps = {
  isOpen: boolean;
  npc: Npc;
  questions: readonly NpcQuestion[];
  onClose: () => void;
  localTimedPractice?: boolean;
  timedPractice?: {
    timerClassName?: string;
    endDescription: string;
    onFinish: () => void;
  };
};

/**
 * 김대리와 아이스브레이킹. 예상 질문을 넘겨 보며 연습하고, 카드를 눌러 모범답안을 본다.
 * 연습 중에 닫으려 하면 종료 확인을 먼저 띄운다.
 */
export function NpcPracticeSheet({
  isOpen,
  npc,
  questions,
  localTimedPractice = false,
  timedPractice,
  onClose,
}: NpcPracticeSheetProps) {
  const nameId = useId();
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isPracticing, setIsPracticing] = useState(false);
  const [isEndConfirmOpen, setIsEndConfirmOpen] = useState(false);
  const question = questions[index];
  // C-12 모범답안 엣지: 실제 대기실에선 답안을 읽다가 종료하면 대기실로 돌아간다.
  const isAnswerExit = localTimedPractice && showAnswer;

  function changeQuestion(nextIndex: number) {
    setIndex(nextIndex);
    setShowAnswer(false);
    setIsPracticing(false);
  }

  function requestClose() {
    if (isPracticing) setIsEndConfirmOpen(true);
    else onClose();
  }

  function returnToQuestion() {
    setIsPracticing(false);
    setShowAnswer(false);
    setIsEndConfirmOpen(false);
  }

  function endPractice() {
    returnToQuestion();
    if (timedPractice) timedPractice.onFinish();
    else onClose();
  }

  if (!question) return null;

  return (
    <>
      <BottomSheet
        className={
          timedPractice || localTimedPractice ? styles.timed : undefined
        }
        isOpen={isOpen}
        onRequestClose={requestClose}
        aria-labelledby={nameId}
      >
        <BottomSheet.Header>
          <div className={styles.header}>
            <BottomSheet.Avatar
              className={styles.avatar}
              src={npc.profileImageUrl}
            />
            <div className={styles.introduction}>
              <h2 id={nameId} className={styles.name}>
                면접 도우미 {npc.name}
              </h2>
              <p className={styles.greeting}>{npc.greeting}</p>
            </div>
            <IconButton
              className={styles.closeButton}
              aria-label={`${npc.name}와 대화 닫기`}
              onClick={requestClose}
            >
              <IconXmarkLine size={20} aria-hidden='true' />
            </IconButton>
          </div>
        </BottomSheet.Header>
        <BottomSheet.Body
          sidebar={
            <BottomSheet.Panel className={styles.tipPanel}>
              <h3 className={styles.tipHeading}>{npc.name}의 답변 팁</h3>
              <ol className={styles.tips}>
                {npc.tips.map((tip, tipIndex) => (
                  <li key={tip} className={styles.tip}>
                    <span className={styles.tipNumber} aria-hidden='true'>
                      {tipIndex + 1}
                    </span>
                    {tip}
                  </li>
                ))}
              </ol>
            </BottomSheet.Panel>
          }
        >
          <BottomSheet.Panel variant={showAnswer ? 'highlighted' : 'default'}>
            <div
              className={localTimedPractice ? styles.localCard : styles.card}
            >
              {(questions.length > 1 || showAnswer) && (
                <div className={styles.navigation}>
                  <div className={styles.meta}>
                    {questions.length > 1 && (
                      <span>
                        {index + 1} / {questions.length}
                      </span>
                    )}
                    {showAnswer && (
                      <span className={styles.answerLabel}>
                        모범답안 · {question.title}
                      </span>
                    )}
                  </div>
                  {questions.length > 1 && (
                    <div className={styles.controls}>
                      <span className={styles.controlsLabel}>다른 질문</span>
                      <IconButton
                        variant='filled'
                        aria-label='이전 질문'
                        disabled={
                          index === 0 || (localTimedPractice && isPracticing)
                        }
                        onClick={() => changeQuestion(index - 1)}
                      >
                        <IconChevronLeftLine />
                      </IconButton>
                      <IconButton
                        variant='filled'
                        aria-label='다음 질문'
                        disabled={
                          index === questions.length - 1 ||
                          (localTimedPractice && isPracticing)
                        }
                        onClick={() => changeQuestion(index + 1)}
                      >
                        <IconChevronRightLine />
                      </IconButton>
                    </div>
                  )}
                </div>
              )}
              <div
                className={
                  localTimedPractice ? styles.localDetails : styles.details
                }
              >
                {showAnswer ? (
                  <p className={styles.answer}>{question.answer}</p>
                ) : (
                  <h3 className={styles.question}>{question.prompt}</h3>
                )}
                <button
                  type='button'
                  className={styles.flipButton}
                  aria-label={
                    showAnswer ? '질문으로 돌아가기' : '모범답안 보기'
                  }
                  aria-expanded={showAnswer}
                  disabled={localTimedPractice && isPracticing}
                  onClick={() => setShowAnswer(!showAnswer)}
                >
                  <IconArrowClockwiseCircularLine
                    size={14}
                    aria-hidden='true'
                  />
                  {showAnswer
                    ? '카드를 누르면 질문으로 돌아가요'
                    : localTimedPractice && isPracticing
                      ? '연습이 끝나면 모범답안을 볼 수 있어요'
                      : '카드를 누르면 모범답안을 볼 수 있어요'}
                </button>
              </div>
              {isPracticing && (timedPractice || localTimedPractice) && (
                <PracticeTimer
                  paused={!!timedPractice && isEndConfirmOpen}
                  className={timedPractice?.timerClassName}
                  onFinish={timedPractice?.onFinish ?? returnToQuestion}
                />
              )}
              <div className={styles.actions}>
                <Button
                  variant={isPracticing || isAnswerExit ? 'dark' : 'primary'}
                  size='large'
                  display='block'
                  onClick={() => {
                    if (isAnswerExit) {
                      endPractice();
                    } else if (isPracticing) {
                      if (localTimedPractice) returnToQuestion();
                      else setIsEndConfirmOpen(true);
                    } else {
                      if (timedPractice || localTimedPractice)
                        setShowAnswer(false);
                      setIsPracticing(true);
                    }
                  }}
                >
                  {isPracticing || isAnswerExit ? '연습 끝내기' : '연습하기'}
                </Button>
                {isPracticing && !timedPractice && (
                  <span
                    className={styles.voiceBadge}
                    role='img'
                    aria-label='연습 중'
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </div>
            </div>
          </BottomSheet.Panel>
        </BottomSheet.Body>
      </BottomSheet>

      <Dialog
        isOpen={isEndConfirmOpen}
        closedby='closerequest'
        onCancel={() => setIsEndConfirmOpen(false)}
      >
        <Dialog.Header className={styles.centeredText}>
          연습을 종료할까요?
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {timedPractice?.endDescription ??
            '종료하면 대기실로 돌아가요. 연습은 언제든 다시 할 수 있어요'}
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            size='large'
            display='block'
            onClick={() => setIsEndConfirmOpen(false)}
          >
            계속 연습하기
          </Button>
          <Button size='large' display='block' onClick={endPractice}>
            종료하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}

/** 실제 대기실과 튜토리얼이 공통으로 사용하는 30초 연습 타이머. */
function PracticeTimer({
  paused,
  className,
  onFinish,
}: {
  paused: boolean;
  className?: string;
  onFinish: () => void;
}) {
  const remaining = usePracticeCountdown(30, paused);
  const finish = useEffectEvent(onFinish);
  useEffect(() => {
    if (!paused && remaining === 0) finish();
  }, [remaining, paused]);
  return (
    <Timer seconds={remaining} label='남은 연습 시간' className={className} />
  );
}
