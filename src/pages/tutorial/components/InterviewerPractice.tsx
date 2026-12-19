import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import { Tabs } from '@/components/common/Tabs';
import { TextArea } from '@/components/common/TextArea';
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

type Step = 'browse' | 'send' | 'reply' | 'end';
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
  const [step, setStep] = useState<Step>('browse');
  const [target, setTarget] = useState<string | null>(null);
  const [source, setSource] = useState<Source>('common');
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [memoTab, setMemoTab] = useState(false);
  const [memos, setMemos] = useState<Record<string, InterviewMemo>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const candidate =
    interviewees.find(({ id }) => id === target) ?? interviewees[0];
  const custom = target ? customQuestions[target] : [];
  const cards = source === 'common' ? common : custom;
  const card = cards[index];
  const memoKey = `${candidate.id}:${card.id}`;
  const saved = memos[memoKey]?.text ?? '';
  const draft = drafts[memoKey] ?? saved;
  const guided = question === 1;
  const busy = step === 'reply' || step === 'end';
  const canSend =
    step === 'send' &&
    !!target &&
    !!text.trim() &&
    !memoTab &&
    (!guided || mic.on);

  function selectCandidate(id: string) {
    setTarget(id);
    if (source === 'custom') {
      setIndex(0);
      setStep('browse');
      setMemoTab(false);
    }
  }

  function browse(next: Source, position = next === source ? index : 0) {
    setMemoTab(false);
    setSource(next);
    setIndex(position);
    if (next !== source || position !== index) setStep('browse');
  }

  function selectCard() {
    setText(card.text);
    setStep('send');
  }

  function send() {
    if (!canSend) return;
    setStep('reply');
    onRespond(target);
  }

  useTutorialTimer(step === 'reply' ? 3000 : null, () => {
    onRespond(null);
    if (!guided) {
      mic.stop();
      setStep('end');
      return;
    }
    setTarget(null);
    setSource('common');
    setIndex(0);
    setStep('browse');
    onSecond();
  });

  function statusMessage() {
    if (step === 'reply') {
      return text.trim() === card.text
        ? `${candidate.name} · ${practiceReplies[card.id]}`
        : `${candidate.name}에게 수정한 질문을 보냈어요`;
    }
    if (guided || step === 'end') return null;
    if (!target) return '이번엔 직접 질문해보세요. 면접자를 먼저 골라주세요.';
    if (memoTab) return '질문 탭으로 돌아가면 연습을 이어갈 수 있어요';
    if (step === 'browse') return '보낼 질문을 선택해주세요';
    if (!text.trim()) return '질문을 입력해주세요';
    return '실전처럼 마이크가 꺼져 있어도 보낼 수 있어요';
  }

  const message = statusMessage();
  return (
    <>
      {message && (
        <Toast showsCheck className={styles.reply} role='status'>
          {message}
        </Toast>
      )}
      <Dialog
        closedby='closerequest'
        isOpen={confirmLeave}
        onCancel={() => setConfirmLeave(false)}
      >
        <Dialog.Header>연습을 중단할까요?</Dialog.Header>
        <Dialog.Description>
          실제 면접에서 나가기를 누르면 나만 내 예약으로 돌아가요. 지금 나가면
          면접관 연습을 처음부터 다시 해야 해요.
        </Dialog.Description>
        <Dialog.Footer>
          <Button variant='secondary' onClick={onSkip}>
            연습 중단
          </Button>
          <Button variant='dark' onClick={() => setConfirmLeave(false)}>
            계속하기
          </Button>
        </Dialog.Footer>
      </Dialog>
      <BottomSheet
        isOpen
        aria-label='면접관 질문 카드'
        className={styles.sheet}
        onRequestClose={() => setConfirmLeave(true)}
      >
        <BottomSheet.Header className={styles.header}>
          <CoachMark
            open={guided && !target}
            interviewRole='interviewer'
            step={1}
            title='질문할 면접자를 골라주세요'
            description='면접자가 두 명이면 질문할 면접자를 먼저 선택해주세요.'
          >
            <div inert={busy || (guided && !!target)}>
              <BottomSheet.CandidateTabs
                candidates={interviewees}
                selectedId={target}
                onSelect={selectCandidate}
              />
            </div>
          </CoachMark>
          <div className={controls.actions}>
            <CoachMark
              open={step === 'end'}
              interviewRole='interviewer'
              step={1}
              total={1}
              title='면접 종료하기를 눌러주세요'
              description='‘면접 종료하기’를 누르면 모두의 면접이 끝나요. 옆의 나가기 아이콘을 누르면 나만 퇴장해요.'
            >
              <Button
                variant='secondary'
                disabled={step !== 'end'}
                onClick={onFinish}
              >
                면접 종료하기
              </Button>
            </CoachMark>
            <IconButton
              aria-label='내 예약으로 나가기'
              title='내 예약으로 나가기'
              variant='filled'
              size='large'
              onClick={() => setConfirmLeave(true)}
            >
              <IconBracketLeftArrowRightLine aria-hidden='true' />
            </IconButton>
          </div>
        </BottomSheet.Header>
        <BottomSheet.Body
          sidebar={
            <div
              inert={guided || !target || step === 'end'}
              className={styles.memo}
            >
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
            open={guided && !!target && !busy}
            interviewRole='interviewer'
            step={step === 'send' ? 3 : 2}
            title={
              step === 'send'
                ? '마이크를 켜고 질문을 읽어주세요'
                : '질문 카드를 골라주세요'
            }
            description={
              step === 'send'
                ? '질문은 수정할 수 있어요. 첫 질문은 마이크를 켠 뒤 ‘질문 보내기’를 눌러주세요.'
                : '탭과 화살표로 질문을 살펴보고 ‘이 질문 선택’을 눌러주세요.'
            }
          >
            <div className={styles.questions}>
              <div inert={busy}>
                <Tabs aria-label='질문과 메모' size='medium'>
                  <Tabs.Item
                    selected={!memoTab && source === 'common'}
                    disabled={!target}
                    onClick={() => browse('common')}
                  >
                    공통 질문 {common.length}
                  </Tabs.Item>
                  <Tabs.Item
                    selected={!memoTab && source === 'custom'}
                    disabled={!custom.length}
                    onClick={() => browse('custom')}
                  >
                    개별 질문{target && ` ${custom.length}`}
                  </Tabs.Item>
                  <Tabs.Item
                    selected={memoTab}
                    disabled={guided || !target}
                    onClick={() => setMemoTab(true)}
                  >
                    메모
                  </Tabs.Item>
                </Tabs>
              </div>
              <BottomSheet.Panel className={controls.panel}>
                <div inert={busy || !target} className={styles.content}>
                  {memoTab ? (
                    <MemoHistory
                      memos={Object.entries(memos)
                        .filter(([key]) => key.startsWith(`${candidate.id}:`))
                        .map(([, memo]) => memo)}
                    />
                  ) : step === 'browse' ? (
                    <QuestionPanel
                      question={card}
                      number={index + 1}
                      total={cards.length}
                      labelIntent
                      onPrevious={
                        index > 0 ? () => browse(source, index - 1) : undefined
                      }
                      onNext={
                        index + 1 < cards.length
                          ? () => browse(source, index + 1)
                          : undefined
                      }
                    />
                  ) : (
                    <>
                      <TextArea
                        aria-label='질문'
                        placeholder='질문을 입력해주세요'
                        value={text}
                        maxLength={2000}
                        showCount={false}
                        onChange={(event) => setText(event.target.value)}
                      />
                      {step === 'send' && (
                        <Button
                          size='small'
                          variant='secondary'
                          onClick={() => setStep('browse')}
                        >
                          다시 고르기
                        </Button>
                      )}
                    </>
                  )}
                </div>
                <div className={controls.dock}>
                  <PracticeDock
                    mic={mic}
                    question={question}
                    disabled={step === 'end' || (guided && step === 'browse')}
                    action={
                      step === 'browse' ? (
                        <Button
                          variant='dark'
                          disabled={!target || memoTab}
                          onClick={selectCard}
                        >
                          이 질문 선택
                        </Button>
                      ) : (
                        <Button
                          variant='dark'
                          disabled={!canSend}
                          onClick={send}
                        >
                          질문 보내기
                        </Button>
                      )
                    }
                  />
                </div>
              </BottomSheet.Panel>
            </div>
          </CoachMark>
        </BottomSheet.Body>
      </BottomSheet>
    </>
  );
}
