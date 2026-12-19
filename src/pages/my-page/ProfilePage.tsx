import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { signupApi } from '@/apis/signupApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Toast } from '@/components/common/Toast';
import {
  signupProgressKey,
  useSignupProgress,
} from '@/hooks/signup/useSignupProgress';
import { PortfolioAttachments } from '@/pages/signup/resume/components/PortfolioAttachments';
import {
  AnswerEntries,
  ExperienceEntries,
} from '@/pages/signup/resume/components/ResumeEntries';
import { ResumeSection } from '@/pages/signup/resume/components/ResumeSection';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { createResumeStore } from '@/stores/signup/resumeStore';
import {
  type SignupProgress,
  updateSignupProgress,
} from '@/stores/signup/signupStorage';
import type {
  Avatar as AvatarChoice,
  IssuedPass,
  SignupOptions,
} from '@/types/signup';
import {
  emptyExperience,
  hasAnswerInput,
  hasExperienceInput,
  newEntry,
  resumeLimits,
} from '@/utils/signup/resumeDraft';
import { ProfileDialog, ProfileHeader } from './components/ProfileHeader';
import { MemberProfile } from './MemberProfile';
import * as profileStyles from './MemberProfile.css';
import * as styles from './MyPage.css';
import { sampleReview, useMyInterviewRecords } from './useMyInterviewRecords';

class StaleResumeError extends Error {}

function savedEntry<T>(value: T) {
  return { ...newEntry(value), saved: value, editing: false };
}

type ContentProps = {
  email: string;
  progress: SignupProgress & { pass: IssuedPass };
  options: SignupOptions;
};

export function ProfilePage() {
  return import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL ? (
    <OfflineProfile />
  ) : (
    <MemberProfile />
  );
}

function OfflineProfile() {
  const email = useAuthStore((state) => state.email);
  const progress = useSignupProgress(email);
  const options = useQuery(
    { queryKey: ['signup', 'options'], queryFn: signupApi.getOptions },
    queryClient,
  );

  if (progress.isError || options.isError)
    return (
      <section className={styles.panel} role='alert'>
        내 정보를 불러오지 못했어요.
      </section>
    );
  if (!email || !progress.data?.pass || !options.data)
    return (
      <section className={styles.panel} role='status'>
        내 정보를 불러오는 중이에요.
      </section>
    );

  return (
    <ProfileContent
      key={email}
      email={email}
      progress={{ ...progress.data, pass: progress.data.pass }}
      options={options.data}
    />
  );
}

function ProfileContent({ email, progress, options }: ContentProps) {
  const { pass, resume } = progress;
  const [revision, setRevision] = useState(progress.resumeRevision ?? 0);

  const [store, setStore] = useState(makeStore);
  const [settings, setSettings] = useState<{
    avatar: AvatarChoice;
    career: string;
  } | null>(null);
  const [remove, setRemove] = useState<(() => void) | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2500);
    return () => window.clearTimeout(timer);
  }, [message]);
  const savedDraft = () => setMessage('임시 저장되었어요.');
  const { records, now, interviewerCount } = useMyInterviewRecords();
  const [error, setError] = useState('');
  const draft = useStore(store, (state) => state.draft);
  const pendingFiles = useStore(store, (state) => state.pendingFiles);
  const career = resume?.careerId ?? pass.careerId ?? '';

  const unfinished =
    draft.experiences.some((row) => row.editing && hasExperienceInput(row)) ||
    draft.answers.some((row) => row.editing && hasAnswerInput(row));

  function makeStore() {
    return createResumeStore({
      careerId: resume?.careerId ?? pass.careerId ?? null,
      experiences: resume?.experiences.length
        ? resume.experiences.map(savedEntry)
        : [newEntry(emptyExperience)],
      answers: resume?.answers.length
        ? resume.answers.map(savedEntry)
        : [newEntry({ questionId: 'initial-answer', text: '' })],
      files: resume?.files ?? [],
    });
  }

  async function save(
    update: Parameters<typeof updateSignupProgress>[1],
    onSaved: () => void,
  ) {
    if (pending) return;
    setPending(true);
    setError('');
    setMessage('');
    try {
      const next = await updateSignupProgress(email, update);
      if (useAuthStore.getState().email !== email) return;
      queryClient.setQueryData(signupProgressKey(email), next);
      onSaved();
      setMessage('저장했어요.');
    } catch (error) {
      setError(
        error instanceof StaleResumeError
          ? '다른 탭에서 이력서가 변경됐어요. 새로고침한 후 다시 수정해 주세요.'
          : '저장하지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      setPending(false);
    }
  }

  function saveResume() {
    const registration = store.getState().prepareRegistration();
    if (!registration || unfinished) return;
    void save(
      (current) => {
        if ((current.resumeRevision ?? 0) !== revision)
          throw new StaleResumeError();
        return {
          resumeRevision: revision + 1,
          resume: {
            ...registration.submission,
            careerId:
              current.resume?.careerId ?? registration.submission.careerId,
          },
        };
      },
      () => {
        setRevision(revision + 1);
        registration.commit();
      },
    );
  }

  function saveSettings() {
    if (!settings) return;
    void save(
      (current) =>
        current.pass
          ? {
              avatar: {
                avatar: settings.avatar,
                nickname: current.pass.nickname,
              },
              pass: { ...current.pass, avatar: settings.avatar },
              resume: settings.career
                ? {
                    experiences: [],
                    answers: [],
                    files: [],
                    ...current.resume,
                    careerId: settings.career,
                  }
                : current.resume,
            }
          : {},
      () => {
        if (settings.career) store.getState().setCareer(settings.career);
        setSettings(null);
      },
    );
  }

  return (
    <section className={styles.panel}>
      <h1>내 정보</h1>
      <ProfileHeader
        avatar={pass.avatar}
        nickname={pass.nickname}
        email={email}
        pending={pending}
        edit={() => {
          setError('');
          setSettings({ avatar: pass.avatar, career });
        }}
      >
        {career && (
          <p>
            경력 구분　
            <strong>
              {options.careers.find(({ id }) => id === career)?.label}
            </strong>
          </p>
        )}
        <p>
          면접 참여　
          <strong>
            면접자 {records.length}회 · 면접관 {interviewerCount}회
          </strong>
        </p>
        {pass.progress.noShowCount > 0 && (
          <p>
            경고 · {pass.progress.noShowCount}/{pass.progress.noShowLimit}
          </p>
        )}
      </ProfileHeader>
      <ProfileKeywords records={records} now={now} />
      <fieldset className={styles.fields} disabled={pending}>
        <ResumeSection
          title='경험 · 경력'
          count={`${draft.experiences.filter(hasExperienceInput).length}개`}
        >
          <ExperienceEntries
            entries={draft.experiences}
            onChange={store.getState().setExperiences}
            onSaved={savedDraft}
            confirmRemove={(action) => setRemove(() => action)}
          />
        </ResumeSection>
        <ResumeSection
          title='자기소개서'
          count={
            !draft.answers.some(hasAnswerInput)
              ? '작성 전'
              : draft.answers.some((row) => row.editing && hasAnswerInput(row))
                ? '작성 중'
                : '작성 완료'
          }
        >
          <AnswerEntries
            entries={draft.answers}
            onChange={store.getState().setAnswers}
            onSaved={savedDraft}
            confirmRemove={(action) => setRemove(() => action)}
          />
        </ResumeSection>
        <ResumeSection
          title='포트폴리오 · 첨부파일'
          count={`${draft.files.length + pendingFiles} / ${resumeLimits.attachments}`}
        >
          <PortfolioAttachments store={store} />
        </ResumeSection>
      </fieldset>
      {error && !settings && (
        <p role='alert' className={styles.error}>
          {error}
        </p>
      )}
      {message && (
        <Toast role='status' showsCheck className={profileStyles.toast}>
          {message}
        </Toast>
      )}
      <div className={styles.actions}>
        <Button
          variant='outline'
          disabled={pending}
          onClick={() => {
            setRevision(progress.resumeRevision ?? 0);
            setStore(makeStore());

            setMessage('');
            setError('');
          }}
        >
          변경 취소
        </Button>
        <Button
          disabled={pending || pendingFiles > 0 || unfinished}
          variant='dark'
          onClick={saveResume}
        >
          변경사항 저장하기
        </Button>
      </div>
      {settings && (
        <ProfileDialog
          avatar={settings.avatar}
          nickname={pass.nickname}
          pending={pending}
          error={error}
          close={() => setSettings(null)}
          save={saveSettings}
          avatarSelect={
            <select
              aria-label='아바타'
              value={settings.avatar}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  avatar: e.target.value === 'girl' ? 'girl' : 'boy',
                })
              }
            >
              <option value='boy'>남자 아바타</option>
              <option value='girl'>여자 아바타</option>
            </select>
          }
        >
          <select
            id='profile-career'
            className={styles.select}
            value={settings.career}
            disabled={pending}
            onChange={(event) =>
              setSettings({
                ...settings,
                career: event.currentTarget.value,
              })
            }
          >
            {!career && <option value=''>미설정</option>}
            {options.careers.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </ProfileDialog>
      )}
      <Dialog
        closedby='closerequest'
        isOpen={Boolean(remove)}
        onCancel={() => setRemove(null)}
      >
        <Dialog.Header>항목을 삭제할까요?</Dialog.Header>
        <Dialog.Description>저장하면 변경 사항이 반영돼요.</Dialog.Description>
        <Dialog.Footer>
          <Button variant='outline' onClick={() => setRemove(null)}>
            취소
          </Button>
          <Button
            variant='danger'
            onClick={() => {
              remove?.();
              setRemove(null);
            }}
          >
            삭제
          </Button>
        </Dialog.Footer>
      </Dialog>
    </section>
  );
}

function ProfileKeywords({
  records,
  now,
}: Pick<ReturnType<typeof useMyInterviewRecords>, 'records' | 'now'>) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const room of records) {
    for (const keyword of sampleReview(room, now)?.keywords ?? []) {
      const previous = counts.get(keyword.label)?.count ?? 0;
      counts.set(keyword.label, {
        ...keyword,
        count: previous + keyword.count,
      });
    }
  }
  const keywords = Array.from(counts.values())
    .sort((left, right) => right.count - left.count)
    .slice(0, 5);

  return (
    <section className={styles.stack}>
      <h2>가장 많이 받은 키워드</h2>
      {keywords.length === 0 ? (
        <p className={styles.muted}>표시할 키워드가 없어요.</p>
      ) : (
        <div className={styles.tags}>
          {keywords.map(({ label, count }) => (
            <span key={label} className={styles.keyword}>
              {label} {count}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
