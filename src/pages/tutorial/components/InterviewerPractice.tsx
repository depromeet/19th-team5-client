import { IconBracketLeftArrowRightLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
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
import { interviewees } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import * as pulse from './ActionPulse.css';
import * as styles from './InterviewerPractice.css';
import { PracticeDock } from './PracticeDock';

type Step = 'browse' | 'send' | 'reply' | 'finishMemo' | 'end';
type Source = 'common' | 'custom';
type Draft = {
  target: string;
  source: Source;
  index: number;
  free: boolean;
  text: string;
};
const common = commonQuestions.slice(0, 5);
const memoLabels = {
  common: '공통 질문',
  custom: '개별 질문',
  free: '자유 메모',
};

export function InterviewerPractice({
  mic,
  paused,
  question,
  onSecond,
  onRespond,
  onSkip,
  onFinish,
}: {
  mic: TutorialMic;
  paused: boolean;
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
  const [memoTab, setMemoTab] = useState(false);
  const [memos, setMemos] = useState<Record<string, CandidateMemos>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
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
  const draft = drafts[draftKey]?.text ?? saved;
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

  function updateDraft(value: string) {
    if (!target) return;
    setDrafts({
      ...drafts,
      [draftKey]: { target, source, index, free: memoTab, text: value },
    });
  }

  // 다른 탭이나 면접자에 남긴 초안까지 한 건씩 확인한다.
  function reviewDrafts(remaining: typeof drafts) {
    const pending = Object.values(remaining).find((item) => {
      const key = getMemoKey({
        part: item.source,
        questionNumber: item.index + 1,
      });
      return (
        item.text.trim() &&
        (item.free || item.text.trim() !== memos[item.target]?.[key]?.text)
      );
    });
    if (!pending) {
      advance();
      return;
    }
    setTarget(pending.target);
    setSource(pending.source);
    setIndex(pending.index);
    setMemoTab(pending.free);
    setStep('finishMemo');
  }

  function dismissDraft() {
    const { [draftKey]: _removed, ...rest } = drafts;
    setDrafts(rest);
    if (step === 'finishMemo') reviewDrafts(rest);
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
    dismissDraft();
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

  useTutorialTimer(
    step === 'reply' ? 3000 : null,
    () => {
      onRespond(null);
      if (!guided) mic.stop();
      reviewDrafts(drafts);
    },
    paused,
  );

  const needsMic = guided && step === 'send' && !!text.trim() && !mic.on;
  const memoEnabled = !!target && (!guided || busy) && step !== 'end';
  const modified = step === 'reply' && text.trim() !== card.text;
  const showAction = !paused && !mic.busy;
  const guideSave = memoEnabled && canSave;
  const guideQuestion = showAction && !guideSave && !memoTab;

  function statusMessage() {
    if (mic.waitingMessage) return mic.waitingMessage;
    if (step === 'end') return '면접 종료하기를 눌러주세요';
    if (step === 'finishMemo')
      return '남은 메모를 저장하거나 저장 없이 계속해주세요';
    if (step === 'reply')
      return modified
        ? `${candidate.name}에게 수정한 질문을 보냈어요`
        : '답변을 들으며 메모를 남길 수 있어요';
    if (!target)
      return guided ? '질문할 면접자를 골라주세요' : '면접자를 먼저 골라주세요';
    if (guideSave) return '작성한 메모를 저장해보세요';
    if (memoTab) return '질문 탭으로 돌아가면 연습을 이어갈 수 있어요';
    if (step === 'browse')
      return guided
        ? '카드를 살펴보고 ‘이 질문 선택’을 눌러주세요'
        : '보낼 질문을 선택해주세요';
    if (!text.trim()) return '질문을 입력하거나 원문을 복원해주세요';
    if (needsMic) return '마이크를 켜고 질문을 읽어주세요';
    return mic.on
      ? '질문을 읽고 질문 보내기를 눌러주세요'
      : '이번에는 음소거로도 질문을 보낼 수 있어요';
  }

  return (
    <BottomSheet
      isOpen
      aria-label='면접관 질문 카드'
      className={styles.sheet}
      onRequestClose={onSkip}
    >
      <BottomSheet.Header className={styles.header}>
        <div
          inert={busy}
          className={!target && showAction ? pulse.candidates : undefined}
        >
          <BottomSheet.CandidateTabs
            candidates={interviewees}
            selectedId={target}
            onSelect={selectCandidate}
          />
        </div>
        {step === 'reply' && (
          <span className={styles.responding}>{candidate.name} 답변 중</span>
        )}
        <div className={controls.actions}>
          <Button
            className={step === 'end' && showAction ? pulse.action : undefined}
            variant='secondary'
            disabled={step !== 'end'}
            onClick={onFinish}
          >
            면접 종료하기
          </Button>
          <IconButton
            aria-label='내 예약으로 나가기'
            title='내 예약으로 나가기'
            variant='filled'
            size='large'
            onClick={onSkip}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </IconButton>
        </div>
      </BottomSheet.Header>
      <Toast showsCheck={modified} role='status' className={styles.guide}>
        {statusMessage()}
      </Toast>
      <BottomSheet.Body
        sidebar={
          <div inert={!memoEnabled} className={styles.memo}>
            {memoEnabled ? (
              <div className={guideSave && showAction ? pulse.save : undefined}>
                <MemoEditor
                  label={
                    memoTab
                      ? '새 자유 메모'
                      : `${memoLabels[part]} ${questionNumber}`
                  }
                  value={draft}
                  canSave={canSave}
                  onChange={updateDraft}
                  onSave={saveMemo}
                />
              </div>
            ) : (
              <p className={styles.empty}>
                {step === 'end'
                  ? '질문 연습을 마쳤어요.'
                  : guided
                    ? '답변이 시작되면 여기에 메모를 남길 수 있어요.'
                    : '면접자를 고르면 메모를 남길 수 있어요.'}
              </p>
            )}
          </div>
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
              {!target ? (
                <p className={styles.empty}>
                  면접자를 고르면 공통 질문과 개별 질문을 볼 수 있어요.
                </p>
              ) : memoTab ? (
                <MemoHistory memos={history} labels={memoLabels} />
              ) : step === 'browse' ? (
                <QuestionPanel
                  question={{
                    ...card,
                    text:
                      text.trim() ||
                      '작성 중인 질문이 비어 있어요. 선택 후 원문을 복원할 수 있어요.',
                  }}
                  number={index + 1}
                  total={cards.length}
                  listLabel={`${memoLabels[source]} 목록`}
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
                guideMic={guideQuestion && needsMic}
                disabled={
                  step === 'end' ||
                  (!mic.on &&
                    (step === 'finishMemo' ||
                      !target ||
                      memoTab ||
                      step === 'browse'))
                }
                action={
                  step === 'finishMemo' ? (
                    <Button
                      variant='secondary'
                      className={
                        showAction && !canSave ? pulse.action : undefined
                      }
                      onClick={dismissDraft}
                    >
                      저장 없이 계속
                    </Button>
                  ) : step === 'browse' ? (
                    <Button
                      variant='dark'
                      className={
                        guideQuestion && target ? pulse.action : undefined
                      }
                      disabled={!target || memoTab}
                      onClick={() => setStep('send')}
                    >
                      이 질문 선택
                    </Button>
                  ) : (
                    <Button
                      variant='dark'
                      className={
                        guideQuestion && canSend ? pulse.action : undefined
                      }
                      disabled={!canSend || mic.busy}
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
      </BottomSheet.Body>
    </BottomSheet>
  );
}
