import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { Tabs } from '@/components/common/Tabs';
import { Toast } from '@/components/common/Toast';
import {
  commonQuestions,
  customQuestions,
} from '@/mocks/interview-room/questions';
import { MemoEditor } from '@/pages/interview-room/components/MemoEditor';
import { MemoHistory } from '@/pages/interview-room/components/MemoHistory';
import { QuestionPanel } from '@/pages/interview-room/components/QuestionPanel';
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import type { InterviewMemo } from '@/types/interview-room/memo';
import { interviewees, practiceReplies } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './InterviewerPractice.css';
import { PracticeDock } from './PracticeDock';
import { notice } from './TutorialInterview.css';

type Step = 'candidate' | 'card' | 'send' | 'reply' | 'second' | 'end';
type Source = 'common' | 'custom';
const common = commonQuestions.slice(0, 5);

export function InterviewerPractice({
  mic,
  question,
  onSecond,
  onRespond,
  onSkip,
  onFinish,
}: {
  mic: TutorialMic;
  question: 1 | 2;
  onSecond: () => void;
  onSkip: () => void;
  onRespond: (id: string | null) => void;
  onFinish: () => void;
}) {
  const [step, setStep] = useState<Step>('candidate');
  const [target, setTarget] = useState<string | null>(null);
  const [source, setSource] = useState<Source>('common');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(false);
  const [memoTab, setMemoTab] = useState(false);
  const [memos, setMemos] = useState<Record<string, InterviewMemo>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const candidate =
    interviewees.find(({ id }) => id === target) ?? interviewees[0];
  const custom = customQuestions[candidate.id];
  const cards = source === 'common' ? common : custom;
  const card = cards[index];
  const memoKey = `${candidate.id}:${card.id}`;
  const saved = memos[memoKey]?.text ?? '';
  const draft = drafts[memoKey] ?? saved;
  const direct = step === 'second';
  const canSend =
    (step === 'send' || direct) && !!target && selected && !memoTab && mic.on;

  function selectCandidate(id: string) {
    setTarget(id);
    if (source === 'custom' && id !== candidate.id) {
      setIndex(0);
      setSelected(false);
    }
    if (step === 'candidate') setStep('card');
  }

  function selectCard(next: Source, position: number) {
    setMemoTab(false);
    setSource(next);
    setIndex(position);
    setSelected(true);
    if (step === 'card') setStep('send');
  }

  function send() {
    if (!canSend) return;
    setStep('reply');
    onRespond(target);
  }

  useTutorialTimer(step === 'reply' ? 3000 : null, () => {
    onRespond(null);
    if (question === 2) {
      setStep('end');
      return;
    }
    setTarget(null);
    setSelected(false);
    setIndex(0);
    setStep('second');
    onSecond();
  });

  return (
    <>
      {(direct || step === 'reply') && (
        <Toast
          showsCheck
          className={direct ? notice : styles.reply}
          role='status'
        >
          {direct
            ? '이번엔 직접 질문해보세요'
            : `${candidate.name} · ${practiceReplies[card.id] ?? '답변 중'}`}
        </Toast>
      )}
      <BottomSheet
        isOpen
        aria-label='면접관 질문 카드'
        className={styles.sheet}
        onRequestClose={onSkip}
      >
        <BottomSheet.Header className={styles.header}>
          <CoachMark
            open={step === 'candidate'}
            interviewRole='interviewer'
            step={1}
            title='질문할 면접자를 골라주세요'
            description='면접자가 두 명이면 질문할 면접자를 먼저 선택해주세요.'
          >
            <div inert={step !== 'candidate' && !direct}>
              <BottomSheet.CandidateTabs
                candidates={interviewees}
                selectedId={target}
                onSelect={selectCandidate}
              />
            </div>
          </CoachMark>
          <CoachMark
            open={step === 'end'}
            interviewRole='interviewer'
            step={1}
            total={1}
            title='면접 종료 버튼을 눌러주세요'
            description='종료하면 모든 참가자의 면접이 함께 끝나요. 연습을 마치려면 강조된 종료 버튼을 눌러주세요.'
          >
            <IconButton
              aria-label='면접 종료하기'
              variant='filled'
              size='large'
              disabled={step !== 'end'}
              onClick={onFinish}
            >
              <IconBracketLeftArrowRightLine />
            </IconButton>
          </CoachMark>
        </BottomSheet.Header>
        <BottomSheet.Body
          sidebar={
            <div inert={!direct || !target} className={styles.memo}>
              <MemoEditor
                label={`Q${index + 1}`}
                value={draft}
                canSave={!!draft.trim() && draft.trim() !== saved}
                onChange={(value) => setDrafts({ ...drafts, [memoKey]: value })}
                onSave={() =>
                  setMemos({
                    ...memos,
                    [memoKey]: {
                      part: source,
                      questionNumber: index + 1,
                      text: draft.trim(),
                    },
                  })
                }
              />
            </div>
          }
        >
          <CoachMark
            open={step === 'card'}
            interviewRole='interviewer'
            step={2}
            title='질문 카드를 골라주세요'
            description='공통 질문이나 미리 작성한 개별 질문 중 하나를 골라주세요.'
          >
            <div className={styles.questions}>
              <div inert={step !== 'card' && !direct}>
                <Tabs aria-label='질문과 메모' size='medium'>
                  <Tabs.Item
                    selected={!memoTab && source === 'common'}
                    onClick={() => selectCard('common', 0)}
                  >
                    공통 질문 {common.length}
                  </Tabs.Item>
                  <Tabs.Item
                    selected={!memoTab && source === 'custom'}
                    onClick={() => selectCard('custom', 0)}
                  >
                    개별 질문 {custom.length}
                  </Tabs.Item>
                  <Tabs.Item
                    selected={memoTab}
                    disabled={!direct}
                    onClick={() => setMemoTab(true)}
                  >
                    메모
                  </Tabs.Item>
                </Tabs>
              </div>
              <BottomSheet.Panel className={controls.panel}>
                <div
                  inert={step !== 'card' && !direct}
                  className={styles.content}
                >
                  {memoTab ? (
                    <MemoHistory
                      memos={Object.entries(memos)
                        .filter(([key]) => key.startsWith(`${candidate.id}:`))
                        .map(([, memo]) => memo)}
                    />
                  ) : (
                    <>
                      <QuestionPanel
                        question={card}
                        number={index + 1}
                        total={cards.length}
                        labelIntent
                        onPrevious={
                          index > 0
                            ? () => selectCard(source, index - 1)
                            : undefined
                        }
                        onNext={
                          index + 1 < cards.length
                            ? () => selectCard(source, index + 1)
                            : undefined
                        }
                      />
                      {!selected && (
                        <button
                          type='button'
                          aria-label='이 질문 선택'
                          className={styles.pick}
                          onClick={() => selectCard(source, index)}
                        />
                      )}
                    </>
                  )}
                </div>
                <CoachMark
                  open={step === 'send'}
                  interviewRole='interviewer'
                  step={3}
                  title='마이크를 켜고 질문을 보내주세요'
                  description='질문 보내기를 누르면 면접자 화면에 카드가 3초 동안 떠요. 마이크를 켜고 질문을 읽어주세요.'
                >
                  <div className={controls.dock}>
                    <PracticeDock
                      mic={mic}
                      question={question}
                      disabled={step !== 'send' && !direct}
                      action={
                        <Button
                          variant='dark'
                          disabled={!canSend}
                          onClick={send}
                        >
                          질문 보내기
                        </Button>
                      }
                    />
                  </div>
                </CoachMark>
              </BottomSheet.Panel>
            </div>
          </CoachMark>
        </BottomSheet.Body>
      </BottomSheet>
    </>
  );
}
