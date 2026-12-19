import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import {
  deleteFile,
  type Experience,
  experiencePayload,
  experiences,
  letters,
  listFiles,
  openFile,
  uploadFile,
} from '@/apis/profileApi';
import { AddButton } from '@/components/common/AddButton';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { PdfDrop } from '@/pages/signup/resume/components/PortfolioAttachments';
import {
  ExperienceCard,
  ExperienceEditor,
  LetterEditor,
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
} from '@/utils/signup/resumeDraft';

type EditorProps = { email: string; onSaved: (message: string) => void };
type Draft = { id?: number; value: ResumeExperience };
function asDraft(item: Experience): ResumeExperience {
  return {
    title: item.title,
    role: item.role,
    description: item.description,
    start: item.startMonth.replace('-', '.'),
    end: item.endMonth?.replace('-', '.') ?? '',
  };
}

export function MemberLetter({ email, onSaved }: EditorProps) {
  const key = ['my-page', email, 'letters'];
  const list = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => letters.list(signal),
      retry: false,
    },
    queryClient,
  );
  const [selected, select] = useState<number>();
  const [draft, setDraft] = useState<{ id?: number; text: string } | null>(
    null,
  );
  const items = list.data ?? [];
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === (draft?.id ?? selected)),
  );
  const letter = draft
    ? items.find((item) => item.id === draft.id)
    : items[index];
  const change = useMutation(
    {
      mutationFn: async (action: 'save' | 'delete') => {
        if (action === 'delete' && letter) await letters.remove(letter.id);
        if (action === 'save' && draft)
          await letters.save(draft.id, { content: draft.text });
      },
      onSuccess: async (_, action) => {
        await queryClient.invalidateQueries({ queryKey: key });
        setDraft(null);
        if (action === 'delete') select(undefined);
        onSaved(action === 'delete' ? '삭제했어요.' : '저장했어요.');
      },
    },
    queryClient,
  );
  return (
    <>
      <LetterEditor
        text={draft?.text ?? letter?.content ?? ''}
        saved={letter?.content ?? ''}
        index={index}
        items={items}
        select={(next) => {
          setDraft(null);
          change.reset();
          select(items[next].id);
        }}
        disabled={!list.isSuccess || change.isPending}
        change={(text) => setDraft({ id: letter?.id, text })}
        clear={() => {
          if (letter) change.mutate('delete');
          else {
            setDraft(null);
            change.reset();
          }
        }}
        save={() => change.mutate('save')}
      />
      {list.isError && (
        <p role='alert'>
          자기소개서를 불러오지 못했어요.{' '}
          <Button onClick={() => void list.refetch()}>다시 시도</Button>
        </p>
      )}
      {change.isError && (
        <p role='alert'>변경하지 못했어요. 다시 시도해 주세요.</p>
      )}
    </>
  );
}

export function MemberExperiences({ email, onSaved }: EditorProps) {
  const key = ['my-page', email, 'experiences'];
  const list = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => experiences.list(signal),
      retry: false,
    },
    queryClient,
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<number | 'draft' | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const change = useMutation(
    {
      mutationFn: async () => {
        if (typeof deleting === 'number') return experiences.remove(deleting);
        if (!draft) return;
        await experiences.save(draft.id, experiencePayload(draft.value));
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
  const items = list.data ?? [];
  const editor =
    draft ??
    (list.isSuccess && !items.length && !dismissed
      ? { value: emptyExperience }
      : null);
  const creating =
    !!draft &&
    draft.id === undefined &&
    Object.values(draft.value).some(Boolean);
  function cancel() {
    setDraft(null);
    setDismissed(true);
    change.reset();
  }
  return (
    <ResumeSection
      title='경험 · 경력'
      count={list.isSuccess ? `${items.length + Number(creating)}개` : ''}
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
              <ExperienceCard
                key={item.id}
                saved={asDraft(item)}
                disabled={!!draft || change.isPending}
                edit={() => {
                  change.reset();
                  setDraft({ id: item.id, value: asDraft(item) });
                }}
                remove={() => {
                  change.reset();
                  setDeleting(item.id);
                }}
              />
            ))}
        {editor && (
          <ExperienceEditor
            index={
              editor.id === undefined
                ? items.length
                : items.findIndex((item) => item.id === editor.id)
            }
            draft={editor.value}
            change={(change) =>
              setDraft({ ...editor, value: { ...editor.value, ...change } })
            }
            cancel={cancel}
            disabled={!list.isSuccess || change.isPending}
            save={() => change.mutate()}
            remove={
              creating || editor.id !== undefined
                ? () => {
                    change.reset();
                    setDeleting(editor.id ?? 'draft');
                  }
                : undefined
            }
          />
        )}
        {!editor && (
          <AddButton
            disabled={!list.isSuccess || change.isPending}
            onClick={() => {
              change.reset();
              setDraft({ value: emptyExperience });
            }}
          >
            경험 추가
          </AddButton>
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
        title='경험을 삭제할까요?'
        confirm={() => {
          if (deleting === 'draft') {
            cancel();
            setDeleting(null);
          } else change.mutate();
        }}
      />
    </ResumeSection>
  );
}

function DeleteDialog({
  title = '항목을 삭제할까요?',
  open,
  pending,
  failed,
  close,
  confirm,
}: {
  title?: string;
  open: boolean;
  pending: boolean;
  failed: boolean;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Dialog isOpen={open} onCancel={() => !pending && close()}>
      <Dialog.Header>{title}</Dialog.Header>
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
            <strong>PDF·{upload.variables.name}</strong>
            <span>
              {formatFileSize(
                Math.round((upload.variables.size * percent) / 100),
              )}{' '}
              / {formatFileSize(upload.variables.size)} · 업로드 중 {percent}%
            </span>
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
