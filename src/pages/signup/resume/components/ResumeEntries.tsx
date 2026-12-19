import {
  IconPencilLine,
  IconTrashcanLine,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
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
import { ResumeSection } from './ResumeSection';

type EntryListProps<T> = {
  entries: Entry<T>[];
  onChange: (update: ResumeEntryUpdate<T>) => void;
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

export function ExperienceCard({
  saved,
  edit,
  remove,
  disabled,
}: {
  saved: Experience;
  edit: () => void;
  remove?: () => void;
  disabled?: boolean;
}) {
  return (
    <article className={s.summary}>
      <div className={s.itemHeading}>
        <h3>{saved.title}</h3>
        <Button
          variant='ghost'
          aria-label='수정'
          onClick={edit}
          disabled={disabled}
        >
          <IconPencilLine size={15} aria-hidden />
        </Button>
        {remove && (
          <Button
            variant='ghost'
            aria-label='삭제'
            onClick={remove}
            disabled={disabled}
          >
            <IconTrashcanLine className={s.trash} size={15} aria-hidden />
          </Button>
        )}
      </div>
      <p className={s.meta}>
        <strong>{saved.role}</strong> <span>·</span> {saved.start} –{' '}
        {saved.end || '재직 중'}
        {saved.end && <small>({monthCount(saved.start, saved.end)}개월)</small>}
      </p>
      <p className={s.savedText}>{saved.description}</p>
    </article>
  );
}

export function ExperienceEntries(
  props: EntryListProps<Experience> & {
    confirmRemove: (remove: () => void, title: string) => void;
  },
) {
  const { entries, onChange } = props;
  return (
    <div className={s.entries}>
      {entries.map((row, index) => {
        const { draft, saved } = row;
        const actions = actionsFor(props, row, validExperience);
        if (!row.editing && saved)
          return (
            <ExperienceCard
              key={row.id}
              saved={saved}
              edit={actions.edit}
              remove={() => props.confirmRemove(actions.remove, saved.title)}
            />
          );
        return (
          <ExperienceEditor
            key={row.id}
            index={index}
            draft={draft}
            change={actions.change}
            cancel={actions.cancel}
            remove={
              hasExperienceInput(row)
                ? () => props.confirmRemove(actions.remove, draft.title)
                : undefined
            }
            save={() => {
              actions.save();
              props.onSaved?.();
            }}
          />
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
export function ExperienceEditor({
  index,
  draft,
  change,
  cancel,
  remove,
  save,
  disabled = false,
}: {
  index: number;
  draft: Experience;
  change: (value: Partial<Experience>) => void;
  cancel: () => void;
  remove?: () => void;
  save: () => void;
  disabled?: boolean;
}) {
  const canSave = !disabled && validExperience(draft);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) save();
      }}
    >
      <fieldset className={s.experience} disabled={disabled}>
        <div className={s.itemHeading}>
          <span>경험 {index + 1}</span>
          <Button variant='ghost' onClick={cancel}>
            취소
          </Button>
        </div>
        <ExperienceFields draft={draft} change={change} />
        {(remove || canSave) && (
          <div className={s.rowActions}>
            {remove && (
              <Button variant='outline' onClick={remove}>
                삭제
              </Button>
            )}
            <Button variant='dark' type='submit' disabled={!canSave}>
              저장
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  );
}

function ExperienceFields({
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
export function LetterEditor({
  text,
  saved,
  change,
  clear,
  save,
  items,
  index,
  select,
  disabled = false,
}: {
  text: string;
  saved: string;
  change: (text: string) => void;
  clear: () => void;
  save: () => void;
  items: { id: string | number }[];
  index: number;
  select: (index: number) => void;
  disabled?: boolean;
}) {
  const dirty = text !== saved;
  return (
    <ResumeSection
      title='자기소개서'
      count={dirty ? '작성 중' : saved ? '작성 완료' : '작성 전'}
    >
      <div className={s.entries}>
        {items.length > 1 && (
          <select
            aria-label='기존 자기소개서 선택'
            value={index}
            disabled={disabled || dirty}
            onChange={(e) => select(Number(e.target.value))}
          >
            {items.map(({ id }, i) => (
              <option key={id} value={i}>
                자기소개서 {i + 1}
              </option>
            ))}
          </select>
        )}
        <TextArea
          className={s.letter}
          aria-label='자기소개서'
          placeholder='자유 형식으로 최대 2,000자까지 작성 가능해요.'
          maxLength={resumeLimits.letterLength}
          value={text}
          disabled={disabled}
          {...validation(text, resumeLimits.letterLength)}
          onChange={(e) => change(e.target.value)}
        />
        {(text || saved) && (
          <div className={s.rowActions}>
            <Button variant='outline' disabled={disabled} onClick={clear}>
              삭제
            </Button>
            <Button
              variant='dark'
              disabled={
                disabled ||
                !dirty ||
                !validResumeText(text, resumeLimits.letterLength)
              }
              onClick={save}
            >
              저장
            </Button>
          </div>
        )}
      </div>
    </ResumeSection>
  );
}

export function AnswerEntries({
  entries,
  onChange,
  onSaved,
}: EntryListProps<Answer>) {
  const [selected, select] = useState(0);
  const index = entries[selected] ? selected : 0;
  const row = entries[index];
  function change(text: string) {
    onChange((rows) =>
      row
        ? rows.map((entry) =>
            entry.id === row.id
              ? {
                  ...entry,
                  draft: { ...entry.draft, text },
                  editing: text !== entry.saved?.text,
                }
              : entry,
          )
        : [newEntry({ questionId: 'initial-answer', text })],
    );
  }
  return (
    <LetterEditor
      text={row?.draft.text ?? ''}
      saved={row?.saved?.text ?? ''}
      change={change}
      items={entries}
      index={index}
      select={select}
      clear={() => {
        onChange((rows) =>
          rows.length > 1
            ? rows.filter((item) => item.id !== row.id)
            : [
                newEntry(
                  { questionId: row.draft.questionId, text: '' },
                  row.id,
                ),
              ],
        );
        select(0);
      }}
      save={() => {
        actionsFor({ entries, onChange }, row, validAnswer).save();
        onSaved?.();
      }}
    />
  );
}
