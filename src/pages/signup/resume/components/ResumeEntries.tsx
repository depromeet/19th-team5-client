import {
  IconPencilLine,
  IconTrashcanLine,
} from '@karrotmarket/react-monochrome-icon';
import { AddButton } from '@/components/common/AddButton';
import { Button } from '@/components/common/Button';
import { TextArea } from '@/components/common/TextArea';
import { TextField } from '@/components/common/TextField';
import { formatInputChange } from '@/utils/formatInput';
import {
  type Answer,
  type Entry,
  type Experience,
  emptyExperience,
  hasExperienceInput,
  monthCount,
  newEntry,
  type ResumeEntryUpdate,
  resumeLimits,
  validAnswer,
  validExperience,
  validExperienceDates,
  validResumeText,
} from '@/utils/signup/resumeDraft';
import * as s from '../ResumeEditorPage.css';

type EntryListProps<T> = {
  entries: Entry<T>[];
  onChange: (update: ResumeEntryUpdate<T>) => void;
  confirmRemove?: (remove: () => void, title?: string) => void;
  onSaved?: () => void;
};

function actionsFor<T>(
  { onChange }: EntryListProps<T>,
  row: Entry<T>,
  valid: (value: T) => boolean,
) {
  const update = (apply: (entry: Entry<T>) => Entry<T>) =>
    onChange((entries) =>
      entries.map((entry) => (entry.id === row.id ? apply(entry) : entry)),
    );
  const remove = () =>
    onChange((entries) => entries.filter((entry) => entry.id !== row.id));
  return {
    change: (changes: Partial<T>) =>
      update((entry) => ({ ...entry, draft: { ...entry.draft, ...changes } })),
    edit: () => update((entry) => ({ ...entry, editing: true })),
    save: () =>
      update((entry) =>
        valid(entry.draft)
          ? { ...entry, saved: entry.draft, editing: false }
          : entry,
      ),
    cancel: () =>
      onChange((entries) =>
        entries.flatMap((entry) => {
          if (entry.id !== row.id) return [entry];
          return entry.saved
            ? [{ ...entry, draft: entry.saved, editing: false }]
            : [];
        }),
      ),
    remove,
  };
}

export function ExperienceEntries(props: EntryListProps<Experience>) {
  const { entries, onChange } = props;
  return (
    <div className={s.entries}>
      {entries.map((row, index) => {
        const { draft, saved } = row;
        const actions = actionsFor(props, row, validExperience);
        if (!row.editing && saved)
          return (
            <article key={row.id} className={s.summary}>
              <div className={s.itemHeading}>
                <h3>{saved.title}</h3>
                <Button
                  variant='ghost'
                  aria-label='수정'
                  onClick={actions.edit}
                >
                  <IconPencilLine size={16} aria-hidden />
                </Button>
                {props.confirmRemove && (
                  <Button
                    variant='ghost'
                    aria-label='삭제'
                    onClick={() =>
                      props.confirmRemove?.(actions.remove, saved.title)
                    }
                  >
                    <IconTrashcanLine size={16} aria-hidden />
                  </Button>
                )}
              </div>
              <p className={s.meta}>
                <strong>{saved.role}</strong> · {saved.start} –{' '}
                {saved.end
                  ? saved.end +
                    ' (' +
                    monthCount(saved.start, saved.end) +
                    '개월)'
                  : '재직 중'}
              </p>
              <p className={s.savedText}>{saved.description}</p>
            </article>
          );
        return (
          <div className={s.experience} key={row.id}>
            <div className={s.itemHeading}>
              <span>경험 {index + 1}</span>
              <Button variant='ghost' onClick={actions.cancel}>
                취소
              </Button>
            </div>
            <ExperienceFields draft={draft} change={actions.change} />
            <div className={s.rowActions}>
              <Button
                variant='outline'
                disabled={!hasExperienceInput(row)}
                onClick={() =>
                  props.confirmRemove && hasExperienceInput(row)
                    ? props.confirmRemove(actions.remove, draft.title)
                    : actions.remove()
                }
              >
                삭제
              </Button>
              <Button
                variant='dark'
                disabled={!validExperience(draft)}
                onClick={() => {
                  actions.save();
                  props.onSaved?.();
                }}
              >
                저장
              </Button>
            </div>
          </div>
        );
      })}
      <AddButton
        aria-label='+ 경험 추가'
        onClick={() =>
          onChange((current) => [...current, newEntry(emptyExperience)])
        }
      >
        경험 추가
      </AddButton>
    </div>
  );
}

function validation(text: string, limit: number) {
  const error = !!text && !validResumeText(text, limit);
  return {
    error,
    helperText: error
      ? '공백만 입력하거나 그림 이모지를 사용할 수 없어요. 최대 ' +
        limit +
        '자까지 입력해 주세요.'
      : undefined,
  };
}
export function ExperienceFields({
  draft,
  change,
}: {
  draft: Experience;
  change: (value: Partial<Experience>) => void;
}) {
  const dates = validExperienceDates(draft);
  const badStart = Boolean(draft.start) && !dates.start;
  const badEnd = Boolean(draft.end) && !dates.end;
  return (
    <>
      <TextField
        label='경험 제목'
        required
        value={draft.title}
        {...validation(draft.title, 50)}
        placeholder='예) 프로젝트 · 인턴 · 동아리 활동'
        onChange={(e) => change({ title: e.target.value })}
      />
      <div className={s.threeFields}>
        <TextField
          label='시작 월'
          required
          value={draft.start}
          placeholder='YYYY.MM'
          inputMode='numeric'
          error={badStart}
          onChange={(e) => change({ start: formatInputChange(e, 'month') })}
        />
        <TextField
          label='종료 월'
          value={draft.end}
          placeholder='재직 중이면 공란'
          inputMode='numeric'
          error={badEnd}
          onChange={(e) => change({ end: formatInputChange(e, 'month') })}
        />
        <TextField
          label='역할'
          required
          value={draft.role}
          {...validation(draft.role, 30)}
          placeholder='예) 팀장'
          onChange={(e) => change({ role: e.target.value })}
        />
      </div>
      {(badStart || badEnd) && (
        <p className={s.error}>
          이번 달까지 YYYY.MM 형식으로 입력해 주세요. 종료 월은 시작 월보다 빠를
          수 없어요.
        </p>
      )}
      <TextArea
        label='내용'
        required
        maxLength={resumeLimits.textLength}
        value={draft.description}
        {...validation(draft.description, resumeLimits.textLength)}
        placeholder='무엇을 했고, 어떤 결과가 있었는지 적어 주세요'
        onChange={(e) => change({ description: e.target.value })}
      />
    </>
  );
}
export function LetterField({
  text,
  change,
}: {
  text: string;
  change: (text: string) => void;
}) {
  return (
    <TextArea
      className={s.letter}
      aria-label='자기소개서'
      placeholder='자유 형식으로 최대 2,000자까지 작성 가능해요.'
      maxLength={resumeLimits.letterLength}
      value={text}
      {...validation(text, resumeLimits.letterLength)}
      onChange={(e) => change(e.target.value)}
    />
  );
}
export function AnswerEntries(props: EntryListProps<Answer>) {
  const { entries, onChange } = props;
  return (
    <div className={s.entries}>
      {entries.map((row) => {
        const actions = actionsFor(props, row, validAnswer);
        const remove = () =>
          props.confirmRemove
            ? props.confirmRemove(actions.remove)
            : actions.remove();
        return (
          <div key={row.id} className={s.answer}>
            {row.editing ? (
              <LetterField
                text={row.draft.text}
                change={(text) => actions.change({ text })}
              />
            ) : (
              <p className={s.summary}>{row.saved?.text}</p>
            )}
            {(row.saved || row.draft.text) && (
              <div className={s.rowActions}>
                <Button
                  variant='outline'
                  onClick={row.editing && row.saved ? actions.cancel : remove}
                >
                  {row.editing && row.saved ? '취소' : '삭제'}
                </Button>
                {row.editing ? (
                  <Button
                    variant='dark'
                    disabled={!validAnswer(row.draft)}
                    onClick={() => {
                      actions.save();
                      props.onSaved?.();
                    }}
                  >
                    저장
                  </Button>
                ) : (
                  <Button variant='outline' onClick={actions.edit}>
                    수정
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {!entries.some((row) => row.editing) && (
        <AddButton
          onClick={() =>
            onChange((rows) => [
              ...rows,
              newEntry({ text: '', questionId: crypto.randomUUID() }),
            ])
          }
        >
          자기소개서 추가
        </AddButton>
      )}
    </div>
  );
}
