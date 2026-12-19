import {
  IconPencilLine,
  IconTrashcanLine,
} from '@karrotmarket/react-monochrome-icon';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  deleteFile,
  type Experience,
  experiencePayload,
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
import { PdfDrop } from '@/pages/signup/resume/components/PortfolioAttachments';
import {
  ExperienceFields,
  LetterField,
} from '@/pages/signup/resume/components/ResumeEntries';
import { ResumeSection } from '@/pages/signup/resume/components/ResumeSection';
import * as resume from '@/pages/signup/resume/ResumeEditorPage.css';
import { queryClient } from '@/queries/queryClient';
import type { ResumeExperience } from '@/types/signup';
import {
  emptyExperience,
  formatFileSize,
  hasPdfHeader,
  resumeLimits,
  validateAttachments,
  validExperience,
  validResumeText,
} from '@/utils/signup/resumeDraft';
import * as profile from './MemberProfile.css';
import * as styles from './MyPage.css';

type EditorProps = { email: string; kind: 'experiences' | 'letters' };
type Draft = { id?: number; value: ResumeExperience | Letter };
function asDraft(item: Experience | Letter): Draft['value'] {
  if ('content' in item) return { content: item.content };
  return {
    title: item.title,
    role: item.role,
    description: item.description,
    start: item.startMonth.replace('-', '.'),
    end: item.endMonth?.replace('-', '.') ?? '',
  };
}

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
        if ('content' in draft.value) await letters.save(draft.id, draft.value);
        else await experiences.save(draft.id, experiencePayload(draft.value));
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
  const editor =
    draft ??
    (list.isSuccess && !list.data.length
      ? { value: experience ? emptyExperience : { content: '' } }
      : null);
  const invalid =
    draft &&
    ('content' in draft.value
      ? !validResumeText(draft.value.content, resumeLimits.letterLength)
      : !validExperience(draft.value));
  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft && list.isSuccess && !change.isPending && !invalid)
      change.mutate();
  }
  return (
    <ResumeSection
      title={title}
      count={list.isSuccess ? `${list.data.length}개` : ''}
    >
      <div className={resume.entries}>
        {list.isPending && <p role='status'>불러오는 중이에요.</p>}
        {list.isError && (
          <p role='alert'>
            목록을 불러오지 못했어요.{' '}
            <Button onClick={() => void list.refetch()}>다시 시도</Button>
          </p>
        )}
        {list.isSuccess &&
          list.data
            .filter((item) => item.id !== draft?.id)
            .map((item) => (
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
                      setDraft({ id: item.id, value: asDraft(item) });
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
        {!editor && (
          <AddButton
            disabled={!list.isSuccess || change.isPending}
            onClick={() => {
              change.reset();
              setDraft({
                value: experience ? emptyExperience : { content: '' },
              });
            }}
          >
            {experience ? '경험 추가' : '자기소개서 추가'}
          </AddButton>
        )}
        {editor && (
          <form
            className={experience ? resume.experience : resume.answer}
            onSubmit={submit}
          >
            <fieldset className={styles.fields} disabled={change.isPending}>
              {'content' in editor.value ? (
                <LetterField
                  text={editor.value.content}
                  change={(content) =>
                    setDraft({ ...editor, value: { content } })
                  }
                />
              ) : (
                <ExperienceFields
                  draft={editor.value}
                  change={(change) => {
                    if (!('content' in editor.value))
                      setDraft({
                        ...editor,
                        value: { ...editor.value, ...change },
                      });
                  }}
                />
              )}
              {draft && (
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
              )}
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

  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const [percent, setPercent] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const upload = useMutation(
    {
      mutationFn: async (file: File) => {
        if (
          validateAttachments([], [file]) ||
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
      files.data.length >= resumeLimits.attachments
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
      count={
        files.isSuccess
          ? `${files.data.length + Number(upload.isPending)} / ${resumeLimits.attachments}`
          : ''
      }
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
        <PdfDrop
          attach={attach}
          error={!!message}
          visible={
            files.isSuccess &&
            files.data.length < resumeLimits.attachments &&
            !upload.isPending
          }
        />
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
        {message && (
          <p role='alert' className={resume.error}>
            {message}
          </p>
        )}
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
