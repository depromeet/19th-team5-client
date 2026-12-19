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
import {
  type CandidateMemos,
  getMemoKey,
} from '@/stores/interview-room/interviewMemoStore';
import { interviewees, practiceReplies } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './InterviewerPractice.css';
import { PracticeDock } from './PracticeDock';

type Step = 'browse' | 'send' | 'reply' | 'finishMemo' | 'end';
type Source = 'common' | 'custom';
const common = commonQuestions.slice(0, 5);
const memoLabels = {
  common: '공통 질문',
  custom: '개별 질문',
  free: '자유 메모',
};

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
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [memoTab, setMemoTab] = useState(false);
  const [memos, setMemos] = useState<Record<string, CandidateMemos>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const candidate =
    interviewees.find(({ id }) => id === target) ?? interviewees[0];
  const custom = target ? customQuestions[target] : [];
  const cards = source === 'common' ? common : custom;
  const card = cards[index];
  const questionKey = `${target}:${card.id}`;
  const text = edits[questionKey] ?? card.text;
  const history = Object.values(target ? (memos[target] ?? {}) : {});
  const part = memoTab ? 'free' : source;
  const questionNumber = memoTab
    ? 1 + history.filter((memo) => memo.part === 'free').length
    : index + 1;
  const memoKey = getMemoKey({ part, questionNumber });
  const draftKey = `${target}:${memoKey}`;
  const saved = target ? (memos[target]?.[memoKey]?.text ?? '') : '';
  const draft = drafts[draftKey] ?? saved;
  const canSave = !!draft.trim() && draft.trim() !== saved;
  const guided = question === 1;
  const busy = step === 'reply' || step === 'finishMemo' || step === 'end';
  const canSend =
    step === 'send' &&
    !!target &&
    !!text.trim() &&
    !memoTab &&
    (!guided || mic.on);

  function selectCandidate(id: string) {
    setTarget(id);
    if (source === 'custom') setIndex(0);
    setStep('browse');
    setMemoTab(false);
  }

  function browse(next: Source, position = next === source ? index : 0) {
    setMemoTab(false);
    setSource(next);
    setIndex(position);
    if (next !== source || position !== index) setStep('browse');
  }

  function saveMemo() {
    if (!target || !canSave) return;
    setMemos({
      ...memos,
      [target]: {
        ...memos[target],
        [memoKey]: { part, questionNumber, text: draft.trim() },
      },
    });
    if (step === 'finishMemo') advance();
  }

  function send() {
    if (!canSend) return;
    setStep('reply');
    onRespond(target);
  }

  function advance() {
    if (!guided) {
      setStep('end');
      return;
    }
    setTarget(null);
    setSource('common');
    setIndex(0);
    setStep('browse');
    onSecond();
  }

  useTutorialTimer(step === 'reply' ? 3000 : null, () => {
    onRespond(null);
    if (!guided) mic.stop();
    // 답변이 끝나도 작성 중인 메모를 저장할 시간을 준다.
    if (canSave) setStep('finishMemo');
    else advance();
  });

  function statusMessage() {
    if (step === 'finishMemo')
      return '작성한 메모를 저장하거나 저장 없이 계속해주세요';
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
              inert={!target || (guided && !busy) || step === 'end'}
              className={styles.memo}
            >
              <MemoEditor
                label={
                  memoTab
                    ? '새 자유 메모'
                    : `${memoLabels[part]} ${questionNumber}`
                }
                value={draft}
                canSave={canSave}
                onChange={(value) =>
                  setDrafts({ ...drafts, [draftKey]: value })
                }
                onSave={saveMemo}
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
                    <MemoHistory memos={history} labels={memoLabels} />
                  ) : step === 'browse' ? (
                    <QuestionPanel
                      question={{ ...card, text: text.trim() || card.text }}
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
                        onChange={(event) =>
                          setEdits({
                            ...edits,
                            [questionKey]: event.target.value,
                          })
                        }
                      />
                      {step === 'send' && (
                        <div className={controls.row}>
                          <Button
                            size='small'
                            variant='secondary'
                            onClick={() => setStep('browse')}
                          >
                            다시 고르기
                          </Button>
                          {text !== card.text && (
                            <Button
                              size='small'
                              variant='secondary'
                              onClick={() =>
                                setEdits({ ...edits, [questionKey]: card.text })
                              }
                            >
                              원문 복원
                            </Button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className={controls.dock}>
                  <PracticeDock
                    mic={mic}
                    question={question}
                    recipient={
                      target && step === 'send' && !memoTab
                        ? candidate.name
                        : undefined
                    }
                    disabled={
                      step === 'end' ||
                      (!guided && step === 'finishMemo') ||
                      (guided && step === 'browse')
                    }
                    action={
                      step === 'finishMemo' ? (
                        <Button variant='secondary' onClick={advance}>
                          저장 없이 계속
                        </Button>
                      ) : step === 'browse' ? (
                        <Button
                          variant='dark'
                          disabled={!target || memoTab}
                          onClick={() => setStep('send')}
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
