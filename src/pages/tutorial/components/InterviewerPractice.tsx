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
import { interviewees, questionDisplayMs } from '../tutorialData';
import type { TutorialMic } from '../useTutorialMic';
import { useTutorialTimer } from '../useTutorialTimer';
import * as pulse from './ActionPulse.css';
import { CoachMark } from './CoachMark';
import * as styles from './InterviewerPractice.css';
import { PracticeDock } from './PracticeDock';

export type InterviewerStep =
  | 'choose'
  | 'send'
  | 'reply'
  | 'finishMemo'
  | 'end';
type Source = 'common' | 'custom' | 'free';
type Draft = {
  target: string;
  source: Source;
  index: number;
  memoTab: boolean;
  memoKey: string;
  text: string;
};
const common = commonQuestions.slice(0, 5);
// 두 번째 질문은 대상 지정 전에도 사전 질문 전체를 탐색한다.
// 메모에는 전체 목록의 위치가 아닌 각 면접자의 질문 번호를 쓴다.
const written = interviewees.flatMap((owner) =>
  customQuestions[owner.id].map((card, index) => ({
    ...card,
    owner,
    number: index + 1,
  })),
);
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
  const guided = question === 1;
  const choosing = step === 'choose';
  const busy = step === 'reply' || step === 'finishMemo' || step === 'end';
  const candidate = interviewees.find(({ id }) => id === target);
  const custom = guided
    ? written.filter(({ owner }) => owner.id === target)
    : written;
  const individual = source === 'custom' ? custom[index] : undefined;
  const card = source === 'common' ? common[index] : individual;
  const total = source === 'common' ? common.length : custom.length;
  const questionKey = `${target}:${card?.id ?? `free-${question}`}`;
  const text = edits[questionKey] ?? card?.text ?? '';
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
  const needsMic = ready && guided && !mic.on;
  const canSend = ready && !needsMic && !mic.busy;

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
    setDrafts({
      ...drafts,
      [draftKey]: { target, source, index, memoTab, memoKey, text: value },
    });
  }

  // 다른 탭이나 면접자에 남긴 초안까지 한 건씩 확인한다.
  function reviewDrafts(remaining: typeof drafts) {
    const pending = Object.values(remaining).find(
      (item) =>
        item.text.trim() &&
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
    setStep('choose');
    onSecond();
  }

  useTutorialTimer(
    step === 'reply' ? questionDisplayMs : null,
    () => {
      onRespond(null);
      if (!guided) mic.stop();
      reviewDrafts(drafts);
    },
    paused,
  );

  const memoEnabled = !!target && (!guided || busy) && step !== 'end';
  const modified = step === 'reply' && !!card && text.trim() !== card.text;
  const showAction = !paused && !mic.busy;
  const guideSave = memoEnabled && canSave;
  const guideQuestion = showAction && !guideSave && !memoTab;
  const guideTabs = guideQuestion && choosing && canChoose;
  const emptyHint = card
    ? '질문을 입력하거나 원문을 복원해주세요.'
    : '면접자에게 물어볼 질문을 직접 입력해주세요.';

  function questionGuide() {
    if (choosing)
      return {
        title: '질문 카드를 골라주세요',
        description:
          '공통 질문, 미리 작성한 개별 질문, 자유 질문 중 하나를 골라주세요.',
      };
    if (!text.trim())
      return { title: '질문을 입력해주세요', description: emptyHint };
    return {
      title: mic.on ? '질문을 보내주세요' : '마이크를 켜고 질문을 읽어주세요',
      description:
        '질문을 읽고 ‘질문 보내기’를 누르면 면접자 화면에 카드가 3초간 떠요.',
    };
  }

  function statusMessage() {
    if (mic.waitingMessage) return mic.waitingMessage;
    if (step === 'end') return null;
    if (step === 'finishMemo')
      return '남은 메모를 저장하거나 저장 없이 계속해주세요';
    if (step === 'reply')
      return modified
        ? `${candidate?.name}에게 수정한 질문을 보냈어요`
        : '질문을 보냈어요. 답변 중에는 메모를 남길 수 있어요.';
    if (guided) return null;
    if (choosing)
      return '이번엔 직접 질문해보세요. 질문 카드를 먼저 고른 뒤 면접자를 지정해요.';
    if (!target)
      return individual
        ? `${individual.owner.name}에게 준비한 질문이에요. 강조된 이름을 선택해주세요.`
        : '이 질문을 받을 면접자를 골라주세요.';
    if (guideSave) return '작성한 메모를 저장해보세요';
    if (memoTab) return '질문 탭으로 돌아가면 연습을 이어갈 수 있어요';
    if (!text.trim()) return emptyHint;
    return mic.on
      ? '질문을 읽고 질문 보내기를 눌러주세요.'
      : '이번에는 음소거로도 질문을 보낼 수 있어요.';
  }

  const status = statusMessage();
  const editor = (
    <div className={controls.row}>
      <TextArea
        className={
          guideQuestion && target && !text.trim() && !busy
            ? pulse.input
            : undefined
        }
        aria-label='질문'
        placeholder={
          target
            ? '질문을 입력해주세요'
            : '면접자를 선택한 뒤 자유 질문을 입력해주세요'
        }
        disabled={!target}
        value={text}
        maxLength={2000}
        showCount={false}
        onChange={(event) =>
          setEdits({ ...edits, [questionKey]: event.target.value })
        }
      />
      {step === 'send' && card && text !== card.text && (
        <Button
          size='small'
          variant='secondary'
          onClick={() => setEdits({ ...edits, [questionKey]: card.text })}
        >
          원문 복원
        </Button>
      )}
    </div>
  );

  return (
    <BottomSheet
      isOpen
      aria-label='면접관 질문 카드'
      className={styles.sheet}
      onRequestClose={onSkip}
    >
      <BottomSheet.Header className={styles.header}>
        <CoachMark
          open={guided && !target && showAction}
          interviewRole='interviewer'
          placement='sheet'
          step={1}
          title='질문할 면접자를 골라주세요'
          description='면접자가 두 명이면 질문을 받을 면접자를 먼저 선택해주세요.'
        >
          <div
            className={
              !target && canTarget && showAction ? pulse.candidates : undefined
            }
          >
            <BottomSheet.CandidateTabs
              candidates={interviewees.map((person) => ({
                ...person,
                disabled:
                  busy ||
                  !canTarget ||
                  (!guided &&
                    !!individual &&
                    individual.owner.id !== person.id),
              }))}
              selectedId={target}
              onSelect={selectCandidate}
            />
          </div>
        </CoachMark>
        {step === 'reply' && (
          <span className={styles.responding}>{candidate?.name} 답변 중</span>
        )}
        <div className={controls.actions}>
          <CoachMark
            open={step === 'end' && showAction}
            interviewRole='interviewer'
            placement='sheet'
            step={1}
            total={1}
            title='면접 종료하기를 눌러주세요'
            description='한 명이 종료하면 모두의 면접이 끝나요. 옆의 나가기 아이콘을 누르면 나만 퇴장해요.'
          >
            <Button
              className={
                step === 'end' && showAction ? pulse.action : undefined
              }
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
            onClick={onSkip}
          >
            <IconBracketLeftArrowRightLine aria-hidden='true' />
          </IconButton>
        </div>
      </BottomSheet.Header>
      {status && (
        <Toast showsCheck={modified} role='status' className={styles.guide}>
          {status}
        </Toast>
      )}
      <BottomSheet.Body
        sidebar={
          <div inert={!memoEnabled} className={styles.memo}>
            {memoEnabled ? (
              <div className={guideSave && showAction ? pulse.save : undefined}>
                <MemoEditor
                  label={
                    part === 'free'
                      ? '새 자유 메모'
                      : `${memoLabels[part]} ${questionNumber}`
                  }
                  hint='연습하며 떠오른 점을 적어 두세요'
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
        <CoachMark
          open={guided && !!target && !busy && showAction}
          interviewRole='interviewer'
          placement='questions'
          step={choosing ? 2 : 3}
          {...questionGuide()}
        >
          <div className={styles.questions}>
            <div inert={busy}>
              <Tabs
                aria-label='질문과 메모'
                size='medium'
                className={styles.tabs}
              >
                {(['common', 'custom', 'free'] as const).map((tab) => (
                  <Tabs.Item
                    key={tab}
                    selected={!choosing && !memoTab && source === tab}
                    className={guideTabs ? pulse.action : undefined}
                    disabled={!canChoose}
                    onClick={() => selectCard(tab)}
                  >
                    {tab === 'common'
                      ? `공통 질문 ${common.length}`
                      : tab === 'custom'
                        ? `개별 질문${canChoose ? ` ${custom.length}` : ''}`
                        : '자유 질문'}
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
                {choosing ? (
                  <p className={styles.empty}>
                    {canChoose
                      ? '공통·개별 질문은 내용을 수정할 수 있고, 자유 질문은 직접 작성할 수 있어요.'
                      : '면접자를 고르면 질문 카드를 볼 수 있어요.'}
                  </p>
                ) : memoTab ? (
                  <MemoHistory memos={history} labels={memoLabels} />
                ) : card ? (
                  <QuestionPanel
                    question={card}
                    editor={target ? editor : undefined}
                    number={index + 1}
                    total={total}
                    listLabel={
                      individual
                        ? `${individual.owner.name} · 개별 질문 ${individual.number} · 전체`
                        : '공통 질문 목록'
                    }
                    labelIntent
                    onPrevious={
                      index > 0
                        ? () => selectCard(source, index - 1)
                        : undefined
                    }
                    onNext={
                      index + 1 < total
                        ? () => selectCard(source, index + 1)
                        : undefined
                    }
                  />
                ) : (
                  editor
                )}
              </div>
              <div className={controls.dock}>
                <PracticeDock
                  mic={mic}
                  question={question}
                  recipient={
                    step === 'send' && !memoTab ? candidate?.name : undefined
                  }
                  guideMic={guideQuestion && needsMic}
                  disabled={
                    step === 'end' ||
                    (!mic.on &&
                      (step === 'finishMemo' || !target || memoTab || choosing))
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
                    ) : (
                      <Button
                        variant='dark'
                        className={
                          guideQuestion && canSend ? pulse.action : undefined
                        }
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
  );
}
