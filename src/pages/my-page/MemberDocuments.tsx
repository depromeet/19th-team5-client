import { useQuery } from '@tanstack/react-query';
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
import { useActionMutation } from '@/queries/useActionMutation';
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
  const change = useActionMutation('자기소개서를 변경하지 못했어요', {
    retryInput: (input) => ({ ...input, before: items.map((item) => item.id) }),
    mutationFn: async ({
      action,
      before,
    }: {
      action: 'save' | 'delete';
      before?: number[];
    }) => {
      if (action === 'delete' && letter) await letters.remove(letter.id);
      if (action === 'save' && draft)
        await letters.save(draft.id, { content: draft.text }, before);
    },
    onSuccess: async (_, { action }) => {
      await queryClient.invalidateQueries({ queryKey: key });
      setDraft(null);
      if (action === 'delete') select(undefined);
      onSaved(action === 'delete' ? '삭제했어요.' : '저장했어요.');
    },
  });
  if (list.isPending) return <p role='status'>자기소개서를 불러오고 있어요.</p>;
  return (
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
      disabled={!list.data || change.isPending}
      change={(text) => setDraft({ id: letter?.id, text })}
      clear={() => {
        if (letter) change.mutate({ action: 'delete' });
        else {
          setDraft(null);
          change.reset();
        }
      }}
      save={() => change.mutate({ action: 'save' })}
    />
  );
}

export function MemberExperiences({ email, onSaved }: EditorProps) {
  const key = ['my-page', email, 'experiences'];
  const list = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => experiences.list(signal),
    },
    queryClient,
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<number | 'draft' | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const change = useActionMutation('경험을 변경하지 못했어요', {
    retryInput: () => list.data?.map((item) => item.id),
    mutationFn: async (before: number[] | undefined) => {
      if (typeof deleting === 'number') return experiences.remove(deleting);
      if (!draft) return;
      await experiences.save(draft.id, experiencePayload(draft.value), before);
    },
    onError: () => list.refetch().then(() => undefined),
    onSuccess: async () => {
      onSaved(deleting === null ? '저장했어요.' : '삭제했어요.');
      setDraft(null);
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: key });
    },
  });
  const items = list.data ?? [];
  const editor =
    draft ??
    (list.data && !items.length && !dismissed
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
      count={list.data ? `${items.length + Number(creating)}개` : ''}
    >
      <div className={resume.entries}>
        {list.isPending && <p role='status'>불러오는 중이에요.</p>}
        {list.data
          ?.filter((item) => item.id !== draft?.id)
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
            disabled={!list.data || change.isPending}
            save={() => change.mutate(undefined)}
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
            disabled={!list.data || change.isPending}
            onClick={() => {
              change.reset();
              setDraft({ value: emptyExperience });
            }}
          >
            경험 추가
          </AddButton>
        )}
      </div>
      <DeleteDialog
        open={deleting !== null}
        pending={change.isPending}
        close={() => setDeleting(null)}
        title='경험을 삭제할까요?'
        confirm={() => {
          if (deleting === 'draft') {
            cancel();
            setDeleting(null);
          } else change.mutate(undefined);
        }}
      />
    </ResumeSection>
  );
}

function DeleteDialog({
  title = '항목을 삭제할까요?',
  open,
  pending,
  close,
  confirm,
}: {
  title?: string;
  open: boolean;
  pending: boolean;
  close: () => void;
  confirm: () => void;
}) {
  return (
    <Dialog isOpen={open} onCancel={() => !pending && close()}>
      <Dialog.Header>{title}</Dialog.Header>
      <Dialog.Description>삭제하면 복구할 수 없어요.</Dialog.Description>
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
    { queryKey: key, queryFn: ({ signal }) => listFiles(signal) },
    queryClient,
  );

  const completing = useRef<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const [percent, setPercent] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const upload = useActionMutation('첨부파일을 등록하지 못했어요', {
    description: () =>
      '등록 여부를 확인할 수 없어요. 다시 시도하면 첨부파일 목록을 먼저 확인해요.',
    handled: (error) =>
      error.message === 'PDF_ONLY' ||
      [
        'INVALID_FILE_TYPE',
        'PORTFOLIO_TOO_LARGE',
        'PORTFOLIO_LIMIT_REACHED',
      ].includes(getApiErrorInfo(error).code ?? '') ||
      !!controller.current?.signal.aborted,
    mutationFn: async (file: File) => {
      if (
        validateAttachments([], [file]) ||
        !hasPdfHeader(await file.slice(0, 1024).arrayBuffer())
      )
        throw new Error('PDF_ONLY');
      if (completing.current !== null) {
        const current = await listFiles(controller.current?.signal);
        if (current.some((item) => item.id === completing.current)) return;
      }
      await uploadFile(file, setPercent, controller.current?.signal, (id) => {
        completing.current = id;
      });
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
      setMessage((code && messages[code]) || '');
      await files.refetch();
    },
  });
  const remove = useActionMutation('첨부파일을 삭제하지 못했어요', {
    mutationFn: deleteFile,
    onSuccess: async () => {
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: key });
    },
  });
  const download = useActionMutation('다운로드 링크를 받지 못했어요', {
    mutationFn: openFile,
  });
  function attach(selected: FileList | null) {
    if (
      !selected?.length ||
      upload.isPending ||
      !files.data ||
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
    completing.current = null;
    upload.mutate(selected[0]);
  }
  return (
    <ResumeSection
      title='포트폴리오 · 첨부파일'
      count={
        files.data
          ? `${files.data.length + Number(upload.isPending)} / ${resumeLimits.attachments}`
          : ''
      }
    >
      <div className={resume.uploads}>
        {files.isPending && <p role='status'>불러오는 중이에요.</p>}
        {files.data?.map((file) => (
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
            !!files.data &&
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
      <DeleteDialog
        open={deleting !== null}
        pending={remove.isPending}
        close={() => setDeleting(null)}
        confirm={() => {
          if (deleting !== null) remove.mutate(deleting);
        }}
      />
    </ResumeSection>
  );
}
