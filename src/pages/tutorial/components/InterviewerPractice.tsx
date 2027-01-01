import {
  IconBracketLeftArrowRightLine,
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { useEffect, useRef, useState } from 'react';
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
import * as controls from '@/pages/waiting-room/components/InterviewerControls.css';
import {
  type CandidateMemos,
  getMemoKey,
} from '@/stores/interview-room/interviewMemoStore';
import { interviewees, questionDisplayMs } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import { CoachMark } from './CoachMark';
import * as styles from './InterviewerPractice.css';
import { PracticeDock } from './PracticeDock';
import { notice } from './TutorialInterview.css';

export type InterviewerStep =
  | 'choose'
  | 'send'
  | 'reply'
  | 'finishMemo'
  | 'end';
type Source = 'common' | 'custom';
type Draft = {
  target: string;
  source: Source;
  index: number;
  memoTab: boolean;
  memoKey: string;
  text: string;
};
// 두 번째 질문은 대상 지정 전에도 사전 질문 전체를 탐색한다.
// 메모에는 전체 목록의 위치가 아닌 각 면접자의 질문 번호를 쓴다.
const written = interviewees.flatMap((owner) =>
  customQuestions[owner.id].map((card, index) => ({
    ...card,
    owner,
    number: index + 1,
  })),
);
// 첫 공통 질문의 미리보기에는 첫 면접자의 두 번째 사전 질문을 사용한다.
const example = written[1];
const common = [example, ...commonQuestions.slice(1, 5)];
const memoLabels = {
  common: '공통 질문',
  custom: '개별 질문',
  free: '자유 메모',
};

export function InterviewerPractice({
  mic,
  paused,
  question,
  step,
  setStep,
  onSecond,
  onRespond,
  onSkip,
  onFinish,
}: {
  mic: TutorialMic;
  paused: boolean;
  question: 1 | 2;
  step: InterviewerStep;
  setStep: (step: InterviewerStep) => void;
  onSecond: () => void;
  onSkip: () => void;
  onRespond: (id: string | null) => void;
  onFinish: () => void;
}) {
  const [target, setTarget] = useState<string | null>(null);
  const [source, setSource] = useState<Source>('common');
  const [index, setIndex] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [memoTab, setMemoTab] = useState(false);
  const [memos, setMemos] = useState<Record<string, CandidateMemos>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const tabsRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const memoRef = useRef<HTMLDivElement>(null);
  const guided = question === 1;
  const choosing = step === 'choose';
  const busy = step === 'reply' || step === 'finishMemo' || step === 'end';
  const custom = guided
    ? written.filter(({ owner }) => owner.id === (target ?? interviewees[0].id))
    : written;
  const individual = source === 'custom' ? custom[index] : undefined;
  const customCount = target ? customQuestions[target].length : custom.length;
  const card = source === 'common' ? common[index] : custom[index];
  const total = source === 'common' ? common.length : custom.length;
  const questionKey = `${target}:${source}:${card.id}`;
  const text = edits[questionKey] ?? card.text;
  const history = Object.values(target ? (memos[target] ?? {}) : {});
  const part = memoTab ? 'free' : source;
  const questionNumber =
    part === 'free'
      ? 1 + history.filter((memo) => memo.part === 'free').length
      : (individual?.number ?? index + 1);
  const memoKey = getMemoKey({ part, questionNumber });
  const draftKey = `${target}:${memoKey}`;
  const saved = target ? (memos[target]?.[memoKey]?.text ?? '') : '';
  const draft = drafts[draftKey]?.text ?? saved;
  const canSave = !!draft.trim() && draft.trim() !== saved;
  const canChoose = !guided || !!target;
  const canTarget = guided || !choosing;
  const ready = step === 'send' && !!target && !!text.trim() && !memoTab;
  // 첫 질문도 먼저 보낸 뒤 마이크를 켜고 읽는다.
  const canSend = ready && !mic.busy;

  // 낮은 화면에서는 시트 안에서 다음 조작 대상이 보이는 만큼만 스크롤한다.
  useEffect(() => {
    if (step === 'choose')
      tabsRef.current?.scrollIntoView({ block: 'nearest' });
    if (ready) dockRef.current?.scrollIntoView({ block: 'nearest' });
    if (step === 'finishMemo')
      memoRef.current?.scrollIntoView({ block: 'nearest' });
  }, [step, ready]);

  function selectCandidate(id: string) {
    setTarget(id);
    setMemoTab(false);
    if (guided) {
      setIndex(0);
      setSource('common');
      setStep('choose');
    }
  }

  function selectCard(next: Source, position = next === source ? index : 0) {
    setMemoTab(false);
    if (!guided && (next !== source || position !== index)) setTarget(null);
    setSource(next);
    setIndex(position);
    setStep('send');
  }

  function updateDraft(value: string) {
    if (!target) return;
    if (step === 'finishMemo' && (!value.trim() || value.trim() === saved)) {
      dismissDraft();
      return;
    }
    setDrafts({
      ...drafts,
      [draftKey]: { target, source, index, memoTab, memoKey, text: value },
    });
  }

  // 현재 입력 중인 초안을 먼저 정리한 뒤 다른 탭이나 면접자의 초안을 확인한다.
  function reviewDrafts(remaining: typeof drafts) {
    const pending = [remaining[draftKey], ...Object.values(remaining)].find(
      (item) =>
        item?.text.trim() &&
        item.text.trim() !== memos[item.target]?.[item.memoKey]?.text,
    );
    if (!pending) {
      advance();
      return;
    }
    setTarget(pending.target);
    setSource(pending.source);
    setIndex(pending.index);
    setMemoTab(pending.memoTab);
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
    if (guided) onRespond(target);
  }

  function advance() {
    setMemoTab(false);
    if (!guided) {
      setStep('end');
      return;
    }
    setTarget(null);
    setSource('common');
    setIndex(0);
    setStep('choose');
    onSecond();
  }

  // 직접 질문을 읽는 동안에는 면접자 답변과 메모 정리 타이머를 시작하지 않는다.
  const readingQuestion = step === 'reply' && !guided && mic.on;
  useEffect(() => {
    if (!guided && step === 'reply') onRespond(readingQuestion ? null : target);
  }, [guided, step, readingQuestion, target, onRespond]);

  useTutorialTimer(
    step === 'reply' && !readingQuestion ? questionDisplayMs : null,
    () => {
      onRespond(null);
      if (!guided) mic.stop();
      reviewDrafts(drafts);
    },
    paused,
  );

  const memoEnabled = !!target && (!guided || busy) && step !== 'end';
  const previewNumber =
    card === example && !memoEnabled ? example.number : questionNumber;
  const showAction = !paused && !mic.busy;
  const choosingCard = guided && !!target && choosing && showAction;
  // 보낸 뒤 카드가 떠 있는 동안에도 마이크를 켜고 읽으라는 안내를 남긴다.
  const sending = guided && showAction && (ready || step === 'reply');

  function practiceNotice() {
    if (readingQuestion) return '질문을 읽고 마이크를 끄세요';
    if (step === 'reply') return '면접자가 답변 중이에요';
    if (step === 'finishMemo') return '메모를 저장하거나 지워주세요';
    if (choosing) return '이번에는 직접 질문해보세요';
    if (memoTab) return '공통·개별 질문 탭을 눌러주세요';
    if (!target)
      return individual
        ? `상단 ‘${individual.owner.name}’를 눌러주세요`
        : '상단 면접자 이름을 눌러주세요';
    if (!text.trim()) return '질문 문장에 내용을 입력하세요';
    return text === card.text
      ? '질문 문장 클릭 → 수정 → 질문 보내기'
      : '아래 ‘질문 보내기’를 누르세요';
  }

  const sheet = (
    <BottomSheet
      isOpen
      aria-label='면접관 질문 카드'
      className={styles.sheet}
      data-guided={guided || step === 'end'}
      onRequestClose={onSkip}
    >
      <BottomSheet.Header className={styles.header}>
        <CoachMark
          open={guided && !target && showAction}
          interviewRole='interviewer'
          placement='candidates'
          step={1}
          title='질문할 면접자를 골라주세요'
          description={
            '면접자가 2명일 경우 질문할 면접자를\n먼저 선택해주세요.'
          }
        >
          <BottomSheet.CandidateTabs
            candidates={interviewees.map((person) => ({
              ...person,
              disabled:
                busy ||
                !canTarget ||
                (!guided && !!individual && individual.owner.id !== person.id),
            }))}
            selectedId={target}
            onSelect={selectCandidate}
          />
        </CoachMark>
        <CoachMark
          open={step === 'end' && showAction}
          interviewRole='interviewer'
          placement='end'
          step={1}
          total={1}
          title='면접 종료 버튼을 눌러주세요'
          description='종료하면 모든 참가자의 면접이 함께 끝나요.'
        >
          <IconButton
            aria-label='면접 종료하기'
            variant='filled'
            size='large'
            disabled={step !== 'end'}
            onClick={onFinish}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </IconButton>
        </CoachMark>
      </BottomSheet.Header>
      <BottomSheet.Body
        sidebar={
          <div ref={memoRef} inert={!memoEnabled} className={styles.memo}>
            <MemoEditor
              label={part === 'free' ? '자유 메모' : `Q${previewNumber}`}
              hint={
                !guided
                  ? target
                    ? '질문하거나 답변을 들으며 메모를 남겨보세요'
                    : '면접자를 선택하면 메모를 작성할 수 있어요'
                  : undefined
              }
              value={draft}
              canSave={memoEnabled && canSave}
              onChange={updateDraft}
              onSave={saveMemo}
            />
          </div>
        }
      >
        <CoachMark
          open={choosingCard}
          interviewRole='interviewer'
          placement='questions'
          step={2}
          title='질문 카드를 골라주세요'
          description='공통 질문,내가 쓴 개별 질문 중 하나를 골라주세요.'
        >
          <div className={styles.questions}>
            <div ref={tabsRef} inert={busy}>
              <Tabs
                aria-label='질문과 메모'
                size='medium'
                className={styles.tabs}
              >
                {(['common', 'custom'] as const).map((tab) => (
                  <Tabs.Item
                    key={tab}
                    selected={!memoTab && source === tab}
                    disabled={!canChoose}
                    onClick={() => selectCard(tab)}
                  >
                    {tab === 'common'
                      ? `공통 질문 ${common.length}`
                      : `개별 질문 ${customCount}`}
                  </Tabs.Item>
                ))}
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
              <div inert={busy} className={styles.content}>
                {memoTab ? (
                  <MemoHistory memos={history} labels={memoLabels} />
                ) : (
                  <>
                    <div className={controls.row}>
                      <textarea
                        rows={1}
                        className={controls.question}
                        aria-label='질문'
                        maxLength={2000}
                        disabled={!canChoose}
                        readOnly={!target}
                        title={
                          target
                            ? '질문 문장을 눌러 직접 수정할 수 있어요'
                            : '질문 문장을 눌러 카드를 선택하세요'
                        }
                        placeholder='보낼 질문을 입력하세요'
                        value={text}
                        onFocus={() => {
                          if (choosing) selectCard(source);
                        }}
                        onClick={() => {
                          if (choosing) selectCard(source);
                        }}
                        onChange={(event) =>
                          setEdits({
                            ...edits,
                            [questionKey]: event.target.value,
                          })
                        }
                      />
                      <span>
                        {individual && target
                          ? `${individual.number} / ${customCount}`
                          : `${index + 1} / ${total}`}
                      </span>
                      <IconButton
                        variant='filled'
                        aria-label='이전 질문'
                        disabled={!canChoose || index === 0}
                        onClick={() => selectCard(source, index - 1)}
                      >
                        <IconChevronLeftLine aria-hidden='true' />
                      </IconButton>
                      <IconButton
                        variant='filled'
                        aria-label='다음 질문'
                        disabled={!canChoose || index + 1 >= total}
                        onClick={() => selectCard(source, index + 1)}
                      >
                        <IconChevronRightLine aria-hidden='true' />
                      </IconButton>
                    </div>
                    <p className={styles.intent}>의도 · {card.intent}</p>
                  </>
                )}
              </div>
              <div ref={dockRef} className={controls.dock}>
                <CoachMark
                  open={sending}
                  interviewRole='interviewer'
                  placement={mic.on ? 'read' : 'send'}
                  step={3}
                  title={'질문을 보낸 다음\n마이크를 켜고 읽어주세요'}
                  description={
                    '질문 보내기를 누르면 면접자 화면에 카드가 3초\n동안 떠요. 이 때 마이크를 켜고 질문을 읽어주세요.'
                  }
                >
                  <PracticeDock
                    mic={mic}
                    question={question}
                    disabled={
                      step === 'end' ||
                      (!mic.on &&
                        (step === 'finishMemo' ||
                          !target ||
                          memoTab ||
                          choosing))
                    }
                    action={
                      <Button
                        variant='dark'
                        className={styles.send}
                        disabled={!canSend}
                        onClick={send}
                      >
                        질문 보내기
                      </Button>
                    }
                  />
                </CoachMark>
              </div>
            </BottomSheet.Panel>
          </div>
        </CoachMark>
      </BottomSheet.Body>
    </BottomSheet>
  );

  return (
    <>
      {((!guided && step !== 'end') || step === 'finishMemo') && (
        <Toast className={notice} role='status' showsCheck>
          {practiceNotice()}
        </Toast>
      )}
      {sheet}
    </>
  );
}
