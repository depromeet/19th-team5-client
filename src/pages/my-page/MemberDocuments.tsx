import {
  IconPaperclipLine,
  IconPencilLine,
  IconPlusSmallLine,
  IconTrashcanLine,
} from '@karrotmarket/react-monochrome-icon';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useRef, useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  deleteFile,
  type Experience,
  experiences,
  type Letter,
  letters,
  listFiles,
  openFile,
  type Saved,
  uploadFile,
} from '@/apis/profileApi';
import { AddButton } from '@/components/common/AddButton';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { TextArea } from '@/components/common/TextArea';
import { TextField } from '@/components/common/TextField';
import { ResumeSection } from '@/pages/signup/resume/components/ResumeSection';
import * as resume from '@/pages/signup/resume/ResumeEditorPage.css';
import { queryClient } from '@/queries/queryClient';
import { formatFileSize, hasPdfHeader } from '@/utils/signup/resumeDraft';
import * as profile from './MemberProfile.css';
import * as styles from './MyPage.css';

type EditorProps = { email: string; kind: 'experiences' | 'letters' };
type Draft = { id?: number; value: Experience | Letter };
const blankExperience: Experience = {
  title: '',
  role: '',
  description: '',
  startMonth: '',
  endMonth: null,
};

export function MemberDocuments({
  email,
  kind,
  onSaved,
}: EditorProps & { onSaved: (message: string) => void }) {
  const experience = kind === 'experiences';
  const title = experience ? '경험 · 경력' : '자기소개서';
  const key = ['my-page', email, kind];
  const list = useQuery<Saved<Experience | Letter>[]>(
    {
      queryKey: key,
      queryFn: ({ signal }) =>
        experience ? experiences.list(signal) : letters.list(signal),
      retry: false,
    },
    queryClient,
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const change = useMutation(
    {
      mutationFn: async () => {
        if (deleting !== null)
          return (experience ? experiences : letters).remove(deleting);
        if (!draft) return;
        if ('content' in draft.value)
          await letters.save(draft.id, { content: draft.value.content });
        else {
          const { title, role, description, startMonth, endMonth } =
            draft.value;
          await experiences.save(draft.id, {
            title,
            role,
            description,
            startMonth,
            endMonth,
          });
        }
      },
      onError: () => list.refetch().then(() => undefined),
      onSuccess: async () => {
        onSaved(deleting === null ? '저장했어요.' : '삭제했어요.');
        setDraft(null);
        setDeleting(null);
        await queryClient.invalidateQueries({ queryKey: key });
      },
    },
    queryClient,
  );
  const invalid =
    draft &&
    ('content' in draft.value
      ? !draft.value.content.trim() || draft.value.content.length > 2000
      : !draft.value.title.trim() ||
        !draft.value.role.trim() ||
        !draft.value.description.trim() ||
        draft.value.description.length > 700);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (list.isSuccess && !change.isPending && !invalid) change.mutate();
  }
  const month = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Seoul',
  })
    .format(new Date())
    .slice(0, 7);
  return (
    <ResumeSection
      title={title}
      optional
      count={list.isSuccess ? `${list.data.length}개` : ''}
    >
      <div className={resume.entries}>
        <p className={resume.help}>
          {experience
            ? '프로젝트 · 인턴 · 동아리 활동 등을 하나씩 추가해요.'
            : '자기소개를 자유롭게 작성해 주세요.'}
        </p>
        {list.isPending && <p role='status'>불러오는 중이에요.</p>}
        {list.isError && (
          <p role='alert'>
            목록을 불러오지 못했어요.{' '}
            <Button onClick={() => void list.refetch()}>다시 시도</Button>
          </p>
        )}
        {list.isSuccess &&
          list.data.map((item) => (
            <article className={profile.document} key={item.id}>
              <div>
                {'content' in item ? (
                  <p className={resume.savedText}>{item.content}</p>
                ) : (
                  <>
                    <strong>{item.title}</strong>
                    <p className={styles.muted}>
                      {item.role} · {item.startMonth} –{' '}
                      {item.endMonth ?? '재직 중'}
                    </p>
                    <p className={resume.savedText}>{item.description}</p>
                  </>
                )}
              </div>
              <div className={styles.actions}>
                <Button
                  variant='ghost'
                  size='small'
                  aria-label='수정'
                  disabled={!!draft || change.isPending}
                  onClick={() => {
                    change.reset();
                    setDraft({ id: item.id, value: item });
                  }}
                >
                  <IconPencilLine size={16} aria-hidden />
                </Button>
                <Button
                  variant='ghost'
                  size='small'
                  aria-label='삭제'
                  className={styles.error}
                  disabled={!!draft || change.isPending}
                  onClick={() => {
                    change.reset();
                    setDeleting(item.id);
                  }}
                >
                  <IconTrashcanLine size={16} aria-hidden />
                </Button>
              </div>
            </article>
          ))}
        {!draft && (
          <AddButton
            variant='box'
            disabled={!list.isSuccess || change.isPending}
            onClick={() => {
              change.reset();
              setDraft({
                value: experience ? blankExperience : { content: '' },
              });
            }}
          >
            <IconPlusSmallLine size={16} aria-hidden />
            {experience ? '경험 추가' : '자기소개서 추가'}
          </AddButton>
        )}
        {draft && (
          <form className={resume.experience} onSubmit={submit}>
            <fieldset className={styles.fields} disabled={change.isPending}>
              {'content' in draft.value ? (
                <TextArea
                  label='자기소개서 내용'
                  maxLength={2000}
                  placeholder='자기소개를 자유롭게 입력해 주세요.'
                  required
                  value={draft.value.content}
                  onChange={(e) =>
                    setDraft({ ...draft, value: { content: e.target.value } })
                  }
                />
              ) : (
                <ExperienceFields
                  value={draft.value}
                  month={month}
                  change={(value) => setDraft({ ...draft, value })}
                />
              )}
              <div className={resume.rowActions}>
                <Button
                  variant='dark'
                  type='submit'
                  disabled={!list.isSuccess || !!invalid}
                >
                  저장
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => {
                    setDraft(null);
                    change.reset();
                  }}
                >
                  취소
                </Button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
      {change.isError && deleting === null && (
        <p role='alert'>입력 내용과 목록을 확인한 뒤 다시 저장해 주세요.</p>
      )}
      <DeleteDialog
        open={deleting !== null}
        pending={change.isPending}
        failed={change.isError}
        close={() => setDeleting(null)}
        confirm={() => change.mutate()}
      />
    </ResumeSection>
  );
}

function ExperienceFields({
  value,
  month,
  change,
}: {
  value: Experience;
  month: string;
  change: (value: Experience) => void;
}) {
  return (
    <>
      <TextField
        label='경험 제목'
        required
        value={value.title}
        onChange={(e) => change({ ...value, title: e.target.value })}
      />
      <div className={resume.threeFields}>
        <TextField
          label='역할'
          required
          value={value.role}
          onChange={(e) => change({ ...value, role: e.target.value })}
        />
        <TextField
          label='시작 월'
          type='month'
          required
          max={month}
          value={value.startMonth}
          onChange={(e) => change({ ...value, startMonth: e.target.value })}
        />
        <TextField
          label='종료 월 (재직 중이면 비워 두세요)'
          type='month'
          min={value.startMonth}
          max={month}
          value={value.endMonth ?? ''}
          onChange={(e) =>
            change({ ...value, endMonth: e.target.value || null })
          }
        />
      </div>
      <TextArea
        maxLength={700}
        label='내용'
        required
        value={value.description}
        onChange={(e) => change({ ...value, description: e.target.value })}
      />
    </>
  );
}

function DeleteDialog({
  open,
  pending,
  failed,
  close,
  confirm,
}: {
  open: boolean;
  pending: boolean;
  failed: boolean;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Dialog isOpen={open} onCancel={() => !pending && close()}>
      <Dialog.Header>항목을 삭제할까요?</Dialog.Header>
      <Dialog.Description>삭제하면 복구할 수 없어요.</Dialog.Description>
      {failed && (
        <Dialog.Body role='alert'>
          삭제하지 못했어요. 다시 시도해 주세요.
        </Dialog.Body>
      )}
      <Dialog.Footer>
        <Button disabled={pending} onClick={close}>
          취소
        </Button>
        <Button disabled={pending} variant='danger' onClick={confirm}>
          삭제
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}

export function MemberPortfolios({ email }: { email: string }) {
  const key = ['my-page', email, 'portfolios'];
  const files = useQuery(
    { queryKey: key, queryFn: ({ signal }) => listFiles(signal), retry: false },
    queryClient,
  );
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const [percent, setPercent] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const upload = useMutation(
    {
      mutationFn: async (file: File) => {
        if (
          !file.size ||
          file.size > 20 * 1024 * 1024 ||
          !/\.pdf$/i.test(file.name) ||
          !hasPdfHeader(await file.slice(0, 1024).arrayBuffer())
        )
          throw new Error('PDF_ONLY');
        await uploadFile(file, setPercent, controller.current?.signal);
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
      onError: async (error) => {
        if (controller.current?.signal.aborted) {
          setMessage('업로드를 중단했어요. 첨부파일 목록을 확인해 주세요.');
          await files.refetch();
          return;
        }
        if (error.message === 'PDF_ONLY') {
          setMessage('20MB 이하의 PDF를 선택해 주세요.');
          return;
        }
        const { code } = getApiErrorInfo(error);
        const messages: Record<string, string> = {
          INVALID_FILE_TYPE: 'PDF 파일을 선택해 주세요.',
          PORTFOLIO_TOO_LARGE: '20MB 이하의 파일을 선택해 주세요.',
          PORTFOLIO_LIMIT_REACHED: '첨부파일은 두 개까지 등록할 수 있어요.',
        };
        setMessage(
          (code && messages[code]) ||
            '등록 여부를 확인할 수 없어요. 다시 올리기 전에 첨부파일 목록을 확인해 주세요.',
        );
        await files.refetch();
      },
    },
    queryClient,
  );
  const remove = useMutation(
    {
      mutationFn: deleteFile,
      onSuccess: async () => {
        setDeleting(null);
        await queryClient.invalidateQueries({ queryKey: key });
      },
    },
    queryClient,
  );
  const download = useMutation({ mutationFn: openFile }, queryClient);
  function attach(selected: FileList | null) {
    if (
      !selected?.length ||
      upload.isPending ||
      !files.isSuccess ||
      files.data.length >= 2
    )
      return;
    if (selected.length > 1) {
      setMessage('파일을 하나씩 올려 주세요.');
      return;
    }
    controller.current = new AbortController();
    setPercent(0);
    setMessage('');
    upload.mutate(selected[0]);
  }
  return (
    <ResumeSection
      title='포트폴리오 · 첨부파일'
      count={files.isSuccess ? `${files.data.length} / 2` : ''}
      optional
    >
      <div className={resume.uploads}>
        {files.isPending && <p role='status'>불러오는 중이에요.</p>}
        {files.isError && (
          <p role='alert'>
            첨부파일을 불러오지 못했어요.{' '}
            <Button onClick={() => void files.refetch()}>다시 시도</Button>
          </p>
        )}
        {files.isSuccess &&
          files.data.map((file) => (
            <div key={file.id} className={resume.file}>
              <span>
                {file.fileName} · {formatFileSize(file.sizeBytes)}
              </span>
              <Button
                variant='outline'
                size='small'
                className={resume.removeFile}
                disabled={download.isPending}
                onClick={() => download.mutate(file.id)}
              >
                다운로드
              </Button>
              <Button
                variant='ghost'
                size='small'
                disabled={remove.isPending}
                onClick={() => {
                  remove.reset();
                  setDeleting(file.id);
                }}
              >
                삭제
              </Button>
            </div>
          ))}
        <input
          ref={input}
          hidden
          aria-label='PDF 첨부'
          type='file'
          accept='.pdf,application/pdf'
          onChange={(e) => {
            attach(e.target.files);
            e.target.value = '';
          }}
        />
        {files.isSuccess && files.data.length < 2 && !upload.isPending && (
          <button
            type='button'
            className={resume.drop}
            data-dragging={dragging}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              attach(e.dataTransfer.files);
            }}
          >
            <span className={resume.clip}>
              <IconPaperclipLine size={24} aria-hidden />
            </span>
            이력서 · 포트폴리오 파일을 여기로 끌어다 놓으세요
            <span className={resume.muted}>PDF · 파일당 20MB · 2개까지</span>
          </button>
        )}
        {upload.isPending && (
          <div className={resume.progressBox}>
            <strong>{upload.variables.name}</strong>업로드 중 {percent}%
            <progress
              className={resume.progress}
              aria-label='PDF 업로드 진행률'
              value={percent}
              max={100}
            />
            <Button
              variant='outline'
              onClick={() => controller.current?.abort()}
            >
              업로드 취소
            </Button>
          </div>
        )}
        {message && <p role='alert'>{message}</p>}
      </div>
      {download.isError && <p role='alert'>다운로드 링크를 받지 못했어요.</p>}
      <DeleteDialog
        open={deleting !== null}
        pending={remove.isPending}
        failed={remove.isError}
        close={() => setDeleting(null)}
        confirm={() => {
          if (deleting !== null) remove.mutate(deleting);
        }}
      />
    </ResumeSection>
  );
}
