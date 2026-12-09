import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { useStore } from 'zustand';
import { signupApi } from '@/apis/signupApi';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Tag } from '@/components/common/Tag';
import {
  signupProgressKey,
  useSignupProgress,
} from '@/hooks/signup/useSignupProgress';
import { PassCard } from '@/pages/signup/pass/components/PassCard';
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
import { requestJobs } from '@/utils/reservation';
import { newEntry } from '@/utils/signup/resumeDraft';
import { MemberProfile } from './MemberProfile';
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
    job: string;
  } | null>(null);
  const [remove, setRemove] = useState<(() => void) | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const draft = useStore(store, (state) => state.draft);
  const pendingFiles = useStore(store, (state) => state.pendingFiles);
  const career = resume?.careerId ?? pass.careerId ?? '';
  const job = progress.desiredJob ?? requestJobs[0];
  const level = options.passLevels.find(
    ({ level }) => level === pass.progress.level,
  );
  const nextLevel = options.passLevels.find(
    ({ level }) => level === pass.progress.level + 1,
  );
  const unfinished = [...draft.experiences, ...draft.answers].some(
    (row) => row.editing,
  );

  function makeStore() {
    return createResumeStore(options, {
      careerId: resume?.careerId ?? pass.careerId ?? null,
      experiences: resume?.experiences.map(savedEntry) ?? [],
      answers: resume?.answers.map(savedEntry) ?? [],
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
    if (!store.getState().draft.careerId) {
      setError('내 정보 수정에서 경력을 선택해 주세요.');
      return;
    }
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
              desiredJob: settings.job,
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
      <div className={styles.profile}>
        <PassCard
          data={{
            kind: 'visitor',
            size: 'S',
            name: pass.nickname,
            portraitUrl: `/images/signup/${pass.avatar}Portrait.png`,
            issuedAt: pass.issuedAt,
            interviews: pass.progress.interviewCount,
            levelLabel:
              `Lv.${pass.progress.level} ${level?.label ?? ''}`.trim(),
          }}
        />
        <div className={styles.stack}>
          <div className={styles.row}>
            <h2>{pass.nickname}</h2>
            <Button
              variant='outline'
              disabled={pending}
              onClick={() => {
                setError('');
                setSettings({ avatar: pass.avatar, career, job });
              }}
            >
              내 정보 수정
            </Button>
          </div>
          <p>
            직군 · {job} ·{' '}
            {options.careers.find(({ id }) => id === career)?.label ?? '미설정'}
          </p>
          <p>아이디 · {email}</p>
          <p>
            경고 · {pass.progress.noShowCount}/{pass.progress.noShowLimit}
          </p>
          <div className={styles.notice}>
            <div className={styles.row}>
              <strong>
                Lv.{pass.progress.level} {level?.label}
              </strong>
              {nextLevel && (
                <span>
                  Lv.{nextLevel.level} {nextLevel.label}
                </span>
              )}
            </div>
            {nextLevel && (
              <progress
                className={styles.audio}
                aria-label='면접 레벨 진행도'
                value={pass.progress.interviewCount}
                max={nextLevel.minInterviews}
              />
            )}
            <p>면접 횟수 {pass.progress.interviewCount}회</p>
          </div>
        </div>
      </div>
      <ProfileKeywords />
      <fieldset className={styles.fields} disabled={pending}>
        <ResumeSection
          title='경험 · 경력'
          count={`${draft.experiences.length}개`}
        >
          <ExperienceEntries
            entries={draft.experiences}
            onChange={store.getState().setExperiences}
            confirmRemove={(action) => setRemove(() => action)}
          />
        </ResumeSection>
        <ResumeSection
          title='자기소개서'
          count={`문항 ${draft.answers.length}개`}
        >
          <AnswerEntries
            entries={draft.answers}
            onChange={store.getState().setAnswers}
            questions={options.questions}
          />
        </ResumeSection>
        <ResumeSection
          title='포트폴리오 · 첨부파일'
          count={`${draft.files.length} / 2`}
          optional
        >
          <PortfolioAttachments store={store} />
        </ResumeSection>
      </fieldset>
      {error && !settings && (
        <p role='alert' className={styles.error}>
          {error}
        </p>
      )}
      {message && <p role='status'>{message}</p>}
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
          취소
        </Button>
        <Button
          disabled={pending || pendingFiles > 0 || unfinished}
          onClick={saveResume}
        >
          저장하기
        </Button>
      </div>
      <Dialog
        closedby='closerequest'
        isOpen={Boolean(settings)}
        onCancel={() => !pending && setSettings(null)}
      >
        <Dialog.Header>내 정보 수정</Dialog.Header>
        <Dialog.Description>
          면접관과 면접자에게 보이는 정보예요.
        </Dialog.Description>
        {settings && (
          <Dialog.Body>
            <Avatar
              className={styles.avatar}
              imageUrl={`/images/signup/${settings.avatar}Profile.png`}
            />
            <strong>{pass.nickname}</strong>
            <label className={styles.stack}>
              아바타
              <select
                className={styles.select}
                value={settings.avatar}
                disabled={pending}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    avatar:
                      event.currentTarget.value === 'girl' ? 'girl' : 'boy',
                  })
                }
              >
                <option value='boy'>남자 아바타</option>
                <option value='girl'>여자 아바타</option>
              </select>
            </label>
            <label className={styles.stack}>
              희망 직군
              <select
                className={styles.select}
                value={settings.job}
                disabled={pending}
                onChange={(event) =>
                  setSettings({ ...settings, job: event.currentTarget.value })
                }
              >
                {requestJobs.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className={styles.stack}>
              경력
              <select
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
            </label>
            <Link to='/forgot-password'>비밀번호 변경</Link>
            {error && (
              <p role='alert' className={styles.error}>
                {error}
              </p>
            )}
          </Dialog.Body>
        )}
        <Dialog.Footer>
          <Button
            variant='outline'
            disabled={pending}
            onClick={() => setSettings(null)}
          >
            취소
          </Button>
          <Button disabled={pending} onClick={saveSettings}>
            저장하기
          </Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog
        closedby='closerequest'
        isOpen={Boolean(remove)}
        onCancel={() => setRemove(null)}
      >
        <Dialog.Header>경험을 삭제할까요?</Dialog.Header>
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

function ProfileKeywords() {
  const { records, now } = useMyInterviewRecords();
  const counts = new Map<
    string,
    { label: string; count: number; positive: boolean }
  >();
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
      {keywords.length ? (
        <div className={styles.tags}>
          {keywords.map(({ label, count, positive }) => (
            <Tag key={label} tone={positive ? 'green' : 'red'}>
              {label} {count}
            </Tag>
          ))}
        </div>
      ) : (
        <p className={styles.muted}>아직 받은 키워드가 없어요.</p>
      )}
    </section>
  );
}
