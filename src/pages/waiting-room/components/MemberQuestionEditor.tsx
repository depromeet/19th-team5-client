import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { putQuestions } from '@/apis/preparationApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { ResumePanel } from '@/components/interview/ResumePanel';
import type { QuestionSelection } from '@/components/question-sheet/QuestionCard';
import { QuestionPanelContent } from '@/components/question-sheet/QuestionPanel';
import * as styles from '@/components/question-sheet/QuestionSheet.css';
import * as layout from '@/components/question-sheet/QuestionSheetLayout.css';
import { QuestionSuggestions } from '@/components/question-sheet/QuestionSuggestions';
import type { Candidate } from '@/types/question-sheet/candidate';
import type { QuestionDraft } from '@/types/question-sheet/questionDraft';
import {
  isMemberQuestionValid,
  maxQuestions,
} from '@/utils/question-sheet/questionDraft';

type Sheets = Record<string, QuestionDraft[]>;
const payload = (rows: readonly QuestionDraft[]) =>
  rows.map(({ text, intent, answerGuide }) => ({
    question: text,
    intent,
    answerGuide,
  }));
const equal = (a: readonly QuestionDraft[], b: readonly QuestionDraft[]) =>
  JSON.stringify(payload(a)) === JSON.stringify(payload(b));
const valid = (rows: readonly QuestionDraft[]) =>
  rows.length <= maxQuestions && rows.every(isMemberQuestionValid);

/** 서버의 질문 목록을 기준으로 작성 및 자동 저장한다. 미완성 입력은 서버에 덮어쓰지 않는다. */
export function MemberQuestionEditor({
  roomId,
  candidates,
  initialCandidateId,
  saved,
  remainingSeconds,
  starting,
  closesAt,
  topOffset,
  headerAction,
  isReconnecting,
  closed,
  onClosed,
  onSaved,
  onClose,
}: {
  roomId: number;
  candidates: readonly Candidate[];
  initialCandidateId?: string;
  saved: Sheets;
  remainingSeconds?: number;
  starting: boolean;
  closesAt: number;
  topOffset: number;
  headerAction?: ReactNode;
  isReconnecting: boolean;
  closed: boolean;
  onClosed: () => void;
  onSaved: (candidateId: string, rows: QuestionDraft[]) => void;
  onClose: () => void;
}) {
  const [candidateId, setCandidateId] = useState(
    initialCandidateId ?? candidates[0]?.id,
  );
  const index = Math.max(
    0,
    candidates.findIndex(({ id }) => id === candidateId),
  );
  const [drafts, setDrafts] = useState<Sheets>({});
  const [selection, setSelection] = useState<QuestionSelection>(null);
  const [history, setHistory] = useState(false);
  const [dialog, setDialog] = useState<'exit' | 'soon' | null>(null);
  const [reminded, setReminded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const failed = useRef('');
  const candidate = candidates[index];
  const id = candidate?.id ?? '';
  const rows = drafts[id] ?? saved[id] ?? [];
  const dirty = !equal(rows, saved[id] ?? []);
  const hasUnsaved = Object.entries(drafts).some(
    ([key, list]) => !equal(list, saved[key] ?? []),
  );
  const completedCount = candidates.filter(
    ({ id }) => (saved[id]?.length ?? 0) > 0,
  ).length;
  const missing = candidates.find(({ id }) => !saved[id]?.length);
  const next = candidates[(index + 1) % candidates.length];
  const disabled = isReconnecting || starting || closed;
  useEffect(() => {
    if (
      reminded ||
      !missing ||
      remainingSeconds === undefined ||
      remainingSeconds > 300 ||
      disabled ||
      dialog !== null
    )
      return;
    // 부모 전체 화면 dialog가 먼저 열린 뒤 안내를 top layer에 올린다.
    const timeout = window.setTimeout(() => {
      setReminded(true);
      setDialog('soon');
    }, 0);
    return () => clearTimeout(timeout);
  }, [reminded, missing, remainingSeconds, disabled, dialog]);

  async function save(key: string, list: QuestionDraft[]) {
    if (
      closed ||
      pending.current ||
      isReconnecting ||
      Date.now() >= closesAt ||
      !valid(list)
    )
      return false;
    if (equal(list, saved[key] ?? [])) return true;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const result = await putQuestions(roomId, Number(key), payload(list));
      onSaved(
        key,
        result.map((q, order) => ({
          id: list[order]?.id ?? `${key}-${order}`,
          text: q.question,
          intent: q.intent,
          answerGuide: q.answerGuide ?? '',
        })),
      );
      setDrafts((current) => {
        if (!current[key] || !equal(current[key], list)) return current;
        const next = { ...current };
        delete next[key];
        return next;
      });
      failed.current = '';
      return true;
    } catch (error) {
      if (getApiErrorInfo(error).code === 'QUESTION_CLOSED') {
        onClosed();
        setDialog(null);
        return false;
      }
      failed.current = JSON.stringify([key, payload(list)]);
      setError('질문을 저장하지 못했어요. 다시 저장해 주세요.');
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  const autoSave = useEffectEvent(() => {
    if (
      !isReconnecting &&
      id &&
      dirty &&
      valid(rows) &&
      failed.current !== JSON.stringify([id, payload(rows)])
    )
      void save(id, rows);
  });
  useEffect(() => {
    if (
      !dirty ||
      closed ||
      isReconnecting ||
      saving ||
      !valid(rows) ||
      failed.current === JSON.stringify([id, payload(rows)])
    )
      return;
    // 카운트다운으로 화면이 숨겨지면 남은 유효 입력을 지체 없이 저장한다.
    const timeout = window.setTimeout(autoSave, starting ? 0 : 650);
    return () => clearTimeout(timeout);
  }, [dirty, closed, isReconnecting, saving, rows, id, starting]);

  function update(list: QuestionDraft[]) {
    if (disabled || Date.now() >= closesAt) return;
    setDrafts((current) => ({ ...current, [id]: list }));
  }
  function add(text = '') {
    if (
      disabled ||
      !valid(rows) ||
      rows.length >= maxQuestions ||
      Date.now() >= closesAt
    )
      return null;
    const newId = crypto.randomUUID();
    update([...rows, { id: newId, text, intent: '', answerGuide: '' }]);
    return newId;
  }
  async function selectCandidate(nextId: string | undefined) {
    if (!nextId || saving || disabled) return;
    if (dirty && valid(rows) && !(await save(id, rows))) return;
    // 미완성 질문은 다시 돌아와 작성할 수 있도록 후보별로 유지한다.
    setCandidateId(nextId);
    setSelection(null);
    setHistory(false);
    setError('');
    setDialog(null);
  }
  async function requestClose() {
    if (saving) return;
    if (!closed && dirty && valid(rows)) await save(id, rows);
    setDialog('exit');
  }

  return (
    <DocumentOverlay
      isOpen={!starting}
      title='면접 준비해볼까요?'
      background='aurora'
      topOffset={topOffset}
      remainingSeconds={remainingSeconds}
      headerAction={headerAction}
      onClose={() => void requestClose()}
    >
      {candidate && (
        <div className={layout.columns}>
          <ResumePanel
            key={`resume-${id}`}
            candidate={candidate}
            variant='interviewer'
            onTabChange={setHistory}
            footer={
              <QuestionSuggestions
                history={history}
                randomize
                disabled={
                  disabled || !valid(rows) || rows.length >= maxQuestions
                }
                onAdopt={(text) => {
                  const newId = add(text);
                  if (newId) setSelection({ id: newId, mode: 'editing' });
                }}
              />
            }
          />
          <QuestionPanelContent
            key={`questions-${id}`}
            candidateLabel={candidate.label}
            closesAt={closesAt}
            completedCount={completedCount}
            candidateCount={candidates.length}
            questions={rows}
            selection={selection}
            onSelect={setSelection}
            requireIntent
            disabled={disabled}
            saving={saving}
            canAdd={valid(rows)}
            onAdd={add}
            onChange={(rowId, patch) =>
              update(
                rows.map((row) =>
                  row.id === rowId ? { ...row, ...patch } : row,
                ),
              )
            }
            onRemove={(rowId) => update(rows.filter((row) => row.id !== rowId))}
            onSave={() => {
              void save(id, rows).then((ok) => {
                if (ok) setSelection(null);
              });
            }}
            footer={
              <>
                {closed && (
                  <p role='alert'>
                    면접이 시작되어 사전 질문 작성이 마감됐어요.
                  </p>
                )}
                {error && <p role='alert'>{error}</p>}
                {saving && <p role='status'>저장 중…</p>}
                {!disabled && !saving && !!error && dirty && valid(rows) && (
                  <Button
                    variant='secondary'
                    onClick={() => void save(id, rows)}
                  >
                    다시 저장
                  </Button>
                )}
                <Button
                  variant='secondary'
                  size='large'
                  disabled={saving}
                  onClick={() => void requestClose()}
                >
                  대기실로 돌아가기
                </Button>
                {next && candidates.length > 1 && (
                  <Button
                    variant='dark'
                    size='large'
                    disabled={saving || disabled}
                    onClick={() => void selectCandidate(next.id)}
                  >
                    <AvatarPortrait
                      size='small'
                      className={styles.nextAvatar}
                    />
                    {next.label} 질문 작성하기
                  </Button>
                )}
              </>
            }
          />
        </div>
      )}
      <Dialog
        isOpen={!starting && dialog === 'exit'}
        closedby='closerequest'
        onCancel={() => setDialog(null)}
      >
        <Dialog.Header className={styles.centeredText}>
          {closed
            ? '사전 질문 작성이 마감됐어요'
            : hasUnsaved
              ? '작성 중인 질문이 있어요'
              : '작성한 질문은 저장돼요'}
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {hasUnsaved
            ? '지금 나가면 저장하지 않은 내용이 사라져요.'
            : closed
              ? '저장한 질문은 면접에서 확인할 수 있어요.'
              : '면접 시작 전까지 다시 작성할 수 있어요.'}
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            display='block'
            size='large'
            onClick={() => setDialog(null)}
          >
            {closed ? '작성 내용 확인하기' : '계속 작성하기'}
          </Button>
          <Button variant='dark' display='block' size='large' onClick={onClose}>
            대기실로 돌아가기
          </Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog
        isOpen={!starting && !closed && dialog === 'soon' && !!missing}
        closedby='closerequest'
        onCancel={() => setDialog(null)}
      >
        <Dialog.Header className={styles.centeredText}>
          곧 면접이 시작돼요
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {missing?.label} 질문을 작성해주세요.
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            variant='secondary'
            display='block'
            size='large'
            disabled={saving}
            onClick={() => void requestClose()}
          >
            대기실로 돌아가기
          </Button>
          <Button
            variant='dark'
            display='block'
            size='large'
            disabled={saving || disabled}
            onClick={() => void selectCandidate(missing?.id)}
          >
            {missing?.label} 질문 작성하기
          </Button>
        </Dialog.Footer>
      </Dialog>
    </DocumentOverlay>
  );
}
