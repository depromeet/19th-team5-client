import { type ReactNode, useId, useState } from 'react';
import { AddButton } from '@/components/common/AddButton';
import type {
  QuestionDraft,
  QuestionPatch,
} from '@/types/question-sheet/questionDraft';
import { QuestionEditor } from './QuestionCard';
import * as styles from './QuestionPanel.css';

export function FirstQuestionPanel({
  candidateLabel,
  completed,
  total,
  draft,
  onStart,
  onChange,
  onSave,
  footer,
}: {
  candidateLabel: string;
  completed: number;
  total: number;
  draft?: QuestionDraft;
  onStart: () => void;
  onChange: (patch: QuestionPatch) => void;
  onSave: (question: QuestionDraft) => void | Promise<void>;
  footer: ReactNode;
}) {
  const headingId = useId();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save() {
    if (!draft || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSave(draft);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.heading}>
          {candidateLabel}에게 물어볼 질문을 작성해주세요
        </h2>
        <span className={styles.count}>
          {completed}/{total}명 완료
        </span>
      </div>
      <p className={styles.helper}>
        면접에 참여하는 모든 면접자에게 질문을 작성해주세요.
      </p>
      <div className={styles.scrollArea} data-empty={!draft}>
        {draft ? (
          <ol className={styles.list} inert={saving} aria-busy={saving}>
            <QuestionEditor
              question={draft}
              number={1}
              onChange={onChange}
              onSave={save}
            />
          </ol>
        ) : (
          <AddButton onClick={onStart}>질문 추가</AddButton>
        )}
        {saving && <p role='status'>질문을 저장하고 있어요.</p>}
        {failed && (
          <p role='alert'>질문을 저장하지 못했어요. 다시 저장해 주세요.</p>
        )}
      </div>
      {footer}
    </section>
  );
}
