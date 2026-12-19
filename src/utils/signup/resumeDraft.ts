import type { ResumeAnswer, ResumeExperience } from '@/types/signup';

export type Experience = ResumeExperience;
export type Answer = ResumeAnswer;
export type Entry<T> = {
  id: string;
  saved: T | null;
  draft: T;
  editing: boolean;
};
export type ResumeEntryUpdate<T> = (entries: Entry<T>[]) => Entry<T>[];
export type ResumeDraft = {
  careerId: string | null;
  experiences: Entry<Experience>[];
  answers: Entry<Answer>[];
  files: File[];
};

export const resumeLimits = {
  textLength: 700,
  letterLength: 2000,
  attachments: 2,
  attachmentSizeMb: 20,
} as const;
const bytesPerKb = 1024;
const bytesPerMb = bytesPerKb * 1024;

export const emptyExperience: Experience = {
  title: '',
  start: '',
  end: '',
  role: '',
  description: '',
};
export function newEntry<T>(
  value: T,
  id: string = crypto.randomUUID(),
): Entry<T> {
  return { id, saved: null, draft: value, editing: true };
}

function validMonth(value: string) {
  return /^\d{4}\.(0[1-9]|1[0-2])$/.test(value);
}

export function monthCount(start: string, end: string) {
  const asMonths = (date: string) =>
    Number(date.slice(0, 4)) * 12 + Number(date.slice(5));
  return asMonths(end) - asMonths(start) + 1;
}

export function validExperienceDates({ start, end }: Experience) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .slice(0, 7)
    .replace('-', '.');
  const startValid = validMonth(start) && start <= today;
  return {
    start: startValid,
    end:
      !end ||
      (validMonth(end) && end <= today && (!startValid || end >= start)),
  };
}

export function validExperience(e: Experience) {
  const dates = validExperienceDates(e);
  return Boolean(
    validResumeText(e.title, 50) &&
      validResumeText(e.role, 30) &&
      validResumeText(e.description, resumeLimits.textLength) &&
      dates.start &&
      dates.end,
  );
}

export function validResumeText(text: string, limit: number) {
  return (
    !!text.trim() &&
    text.length <= limit &&
    !/\p{Emoji_Presentation}|\uFE0F|\u20E3/u.test(text)
  );
}

export function validAnswer(answer: Answer) {
  return validResumeText(answer.text, resumeLimits.letterLength);
}

export function getSubmittableEntry<T>(
  row: Entry<T>,
  valid: (value: T) => boolean,
) {
  if (valid(row.draft)) return row.draft;
  return row.saved !== null && valid(row.saved) ? row.saved : null;
}

export function getResumeLimitError(draft: ResumeDraft) {
  if (draft.files.length > resumeLimits.attachments)
    return `PDF는 최대 ${resumeLimits.attachments}개까지 제출할 수 있어요. 첨부파일을 줄여 주세요.`;
  return '';
}

export function hasExperienceInput(row: Entry<Experience>) {
  return row.saved !== null || Object.values(row.draft).some(Boolean);
}

export function hasAnswerInput(row: Entry<Answer>) {
  return row.saved !== null || row.draft.text.length > 0;
}

export function sameAttachment(a: File, b: File) {
  return (
    a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
  );
}

export function validateAttachments(files: File[], selected: File[]) {
  if (files.length + selected.length > resumeLimits.attachments)
    return `PDF는 최대 ${resumeLimits.attachments}개까지 첨부할 수 있어요.`;
  if (selected.some((file) => Array.from(file.name).length > 255))
    return '파일명은 255자까지 사용할 수 있어요.';
  if (selected.some((file) => !/\.pdf$/i.test(file.name)))
    return 'PDF 파일만 첨부할 수 있어요.';
  if (
    selected.some(
      (file) => file.size > resumeLimits.attachmentSizeMb * bytesPerMb,
    )
  )
    return `파일당 ${resumeLimits.attachmentSizeMb}MB 이하의 PDF를 선택해주세요.`;
  if (
    selected.some((file, index) =>
      [...files, ...selected.slice(0, index)].some((existing) =>
        sameAttachment(file, existing),
      ),
    )
  )
    return '이미 선택한 파일이에요.';
  return '';
}

export function hasPdfHeader(result: FileReader['result']) {
  return (
    result instanceof ArrayBuffer &&
    new TextDecoder().decode(result.slice(0, 1024)).includes('%PDF-')
  );
}

export function formatFileSize(bytes: number) {
  if (bytes < bytesPerKb) return `${bytes}B`;
  if (bytes < bytesPerMb) return `${Number((bytes / bytesPerKb).toFixed(1))}KB`;
  return `${Number((bytes / bytesPerMb).toFixed(1))}MB`;
}

export function createResumeDraft(): ResumeDraft {
  return {
    careerId: null,
    // 두 탭이 초안 저장 전에 열려도 각각 같은 기본 항목을 편집한다.
    experiences: [newEntry(emptyExperience, 'initial-experience')],
    answers: [
      newEntry({ questionId: 'initial-answer', text: '' }, 'initial-answer'),
    ],
    files: [],
  };
}
