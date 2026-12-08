import { useMutation, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { type FormEvent, useState } from 'react';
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
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { TextArea } from '@/components/common/TextArea';
import { TextField } from '@/components/common/TextField';
import { ResumeSection } from '@/pages/signup/resume/components/ResumeSection';
import { queryClient } from '@/queries/queryClient';
import { formatFileSize, hasPdfHeader } from '@/utils/signup/resumeDraft';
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

export function MemberDocuments({ email, kind }: EditorProps) {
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
        setDraft(null);
        setDeleting(null);
        await queryClient.invalidateQueries({ queryKey: key });
      },
    },
    queryClient,
  );
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!change.isPending) change.mutate();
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
      count={list.isSuccess ? `${list.data.length}개` : ''}
    >
      {list.isPending && <p role='status'>불러오는 중이에요.</p>}
      {list.isError && (
        <p role='alert'>
          목록을 불러오지 못했어요.{' '}
          <Button onClick={() => void list.refetch()}>다시 시도</Button>
        </p>
      )}
      {list.isSuccess &&
        list.data.map((item) => (
          <article className={styles.card} key={item.id}>
            {'content' in item ? (
              <p>{item.content}</p>
            ) : (
              <>
                <h3>{item.title}</h3>
                <p>
                  {item.role} · {item.startMonth} – {item.endMonth ?? '재직 중'}
                </p>
                <p>{item.description}</p>
              </>
            )}
            <Button
              disabled={!!draft || change.isPending}
              onClick={() => {
                change.reset();
                setDraft({ id: item.id, value: item });
              }}
            >
              수정
            </Button>
            <Button
              variant='text'
              disabled={!!draft || change.isPending}
              onClick={() => {
                change.reset();
                setDeleting(item.id);
              }}
            >
              삭제
            </Button>
          </article>
        ))}
      {!draft && (
        <Button
          disabled={!list.isSuccess || change.isPending}
          onClick={() => {
            change.reset();
            setDraft({ value: experience ? blankExperience : { content: '' } });
          }}
        >
          {experience ? '경험 추가' : '자기소개서 추가'}
        </Button>
      )}
      {draft && (
        <form onSubmit={submit}>
          <fieldset className={styles.stack} disabled={change.isPending}>
            {'content' in draft.value ? (
              <TextArea
                label='자기소개서 내용'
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
            <Button
              type='submit'
              disabled={
                !list.isSuccess ||
                ('content' in draft.value && !draft.value.content.trim())
              }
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
          </fieldset>
        </form>
      )}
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
        onChange={(e) => change({ ...value, endMonth: e.target.value || null })}
      />
      <TextArea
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
        await uploadFile(file, setPercent);
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
      onError: async (error) => {
        if (error.message === 'PDF_ONLY') {
          setMessage('20MB 이하의 PDF를 선택해 주세요.');
          return;
        }
        const code = axios.isAxiosError(error)
          ? error.response?.data?.code
          : undefined;
        const messages: Record<string, string> = {
          INVALID_FILE_TYPE: 'PDF 파일을 선택해 주세요.',
          PORTFOLIO_TOO_LARGE: '20MB 이하의 파일을 선택해 주세요.',
          PORTFOLIO_LIMIT_REACHED: '첨부파일은 두 개까지 등록할 수 있어요.',
        };
        setMessage(
          messages[code] ??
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
  return (
    <ResumeSection
      title='포트폴리오 · 첨부파일'
      count={files.isSuccess ? `${files.data.length} / 2` : ''}
      optional
    >
      {files.isPending && <p role='status'>불러오는 중이에요.</p>}
      {files.isError && (
        <p role='alert'>
          첨부파일을 불러오지 못했어요.{' '}
          <Button onClick={() => void files.refetch()}>다시 시도</Button>
        </p>
      )}
      {files.isSuccess &&
        files.data.map((file) => (
          <div key={file.id} className={styles.row}>
            <span>
              {file.fileName} · {formatFileSize(file.sizeBytes)}
            </span>
            <Button
              disabled={download.isPending}
              onClick={() => download.mutate(file.id)}
            >
              다운로드
            </Button>
            <Button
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
      <label>
        PDF 첨부
        <input
          type='file'
          accept='.pdf,application/pdf'
          disabled={
            !files.isSuccess || files.data.length >= 2 || upload.isPending
          }
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              setPercent(0);
              setMessage('');
              upload.mutate(file);
            }
          }}
        />
      </label>
      {upload.isPending && (
        <progress aria-label='PDF 업로드 진행률' value={percent} max={100} />
      )}
      {message && <p role='alert'>{message}</p>}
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
