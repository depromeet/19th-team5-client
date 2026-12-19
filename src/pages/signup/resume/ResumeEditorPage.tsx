import {
  IconCheckmarkLine,
  IconILowercaseSerifCircleLine,
} from '@karrotmarket/react-monochrome-icon';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  Navigate,
  useBeforeUnload,
  useBlocker,
  useLocation,
} from 'react-router';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Radio } from '@/components/common/Radio';
import { Toast } from '@/components/common/Toast';
import { signupPaths } from '@/constants/common/paths';
import { useSignupCompletion } from '@/hooks/signup/useSignupCompletion';
import {
  useResumeStore,
  useSignupContext,
} from '@/hooks/signup/useSignupContext';
import { canRegisterResume } from '@/stores/signup/resumeStore';
import { isCompleteAvatarDraft } from '@/utils/signup/avatarDraft';
import {
  getResumeLimitError,
  getSubmittableEntry,
  hasExperienceInput,
  resumeLimits,
  validAnswer,
  validExperience,
} from '@/utils/signup/resumeDraft';
import * as signup from '../SignupLayout.css';
import { SignupPortfolioAttachments } from './components/PortfolioAttachments';
import { ResumeConfirmationDialog } from './components/ResumeConfirmationDialog';
import { dialog } from './components/ResumeConfirmationDialog.css';
import { AnswerEntries, ExperienceEntries } from './components/ResumeEntries';
import { ResumeSection } from './components/ResumeSection';
import * as s from './ResumeEditorPage.css';

type ResumeConfirmation = 'register' | 'skip';

export function ResumeEditorPage() {
  const {
    avatar: [avatar],
    options: { careers },
    syncResumeDraft,
    resume: store,
  } = useSignupContext();
  const resume = useResumeStore((state) => state.draft);
  const pendingFiles = useResumeStore((state) => state.pendingFiles);
  const setCareer = useResumeStore((state) => state.setCareer);
  const setExperiences = useResumeStore((state) => state.setExperiences);
  const setAnswers = useResumeStore((state) => state.setAnswers);
  const prepareRegistration = useResumeStore(
    (state) => state.prepareRegistration,
  );
  const ready = useResumeStore(canRegisterResume);
  const [confirmation, setConfirmation] = useState<ResumeConfirmation | null>(
    null,
  );
  const [remove, setRemove] = useState<{
    action: () => void;
    title?: string;
  } | null>(null);
  const [notice, setNotice] = useState(0);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(0), 2500);
    return () => window.clearTimeout(id);
  }, [notice]);
  const actions = {
    onSaved: () => {
      void syncResumeDraft().then(
        () => setNotice(Date.now()),
        () => setNotice(0),
      );
    },
    confirmRemove: (action: () => void, title?: string) =>
      setRemove({ action, title }),
  };
  const completion = useSignupCompletion();
  const registrationSync = useMutation({ mutationFn: syncResumeDraft });
  const pending = registrationSync.isPending || completion.isPending;
  const { state } = useLocation();
  const back = useBlocker(
    ({ historyAction }) =>
      historyAction === 'POP' && isCompleteAvatarDraft(avatar),
  );
  useBeforeUnload((event) => {
    event.preventDefault();
    event.returnValue = true;
  });
  if (!isCompleteAvatarDraft(avatar))
    return <Navigate to={signupPaths.avatar} state={state} replace />;
  const experienceCount = resume.experiences.filter((entry) =>
    getSubmittableEntry(entry, validExperience),
  ).length;
  const answerCount = resume.answers.filter((entry) =>
    getSubmittableEntry(entry, validAnswer),
  ).length;
  const limitError = getResumeLimitError(resume);
  const fileCount = resume.files.length;
  const score = Math.min(
    5,
    experienceCount + answerCount + Math.min(1, fileCount),
  );
  function confirm() {
    if (!isCompleteAvatarDraft(avatar) || pending) return;
    if (back.state === 'blocked') {
      back.proceed();
      return;
    }
    if (!confirmation) return;
    if (confirmation === 'skip') {
      completion.complete(avatar);
      return;
    }

    registrationSync.mutate(undefined, {
      onSuccess: () => {
        const registration = prepareRegistration();
        if (!registration || !canRegisterResume(store.getState())) {
          setConfirmation(null);
          return;
        }
        completion.complete(
          {
            ...avatar,
            careerId: registration.submission.careerId,
            resume: registration.submission,
          },
          registration.commit,
        );
      },
    });
  }
  function closeConfirmation() {
    if (pending) return;
    back.reset?.();
    registrationSync.reset();
    completion.reset();
    setConfirmation(null);
  }
  const hasCareer = careers.some(({ id }) => id === resume.careerId);
  const checks = [
    [
      '경력',
      careers.find((c) => c.id === resume.careerId)?.label ?? '미작성',
      hasCareer,
    ],
    ['경험', `${experienceCount}개`, experienceCount > 0],
    ['자기소개서', answerCount ? '작성 완료' : '작성 전', answerCount > 0],
    ['포트폴리오 · 첨부', `${fileCount}개 첨부`, fileCount > 0],
  ] as const;
  return (
    <div className={s.background}>
      {notice > 0 && (
        <Toast className={s.toast} role='status' showsCheck>
          임시 저장 되었습니다.
        </Toast>
      )}
      <div className={s.layout}>
        <div
          className={s.paper}
          data-filled={hasCareer || score > 0 || pendingFiles > 0}
        >
          <h1 className={signup.title}>경험을 쓸수록 질문이 날카로워져요</h1>
          <p className={signup.notice}>
            <IconILowercaseSerifCircleLine
              className={signup.noticeIcon}
              size={20}
              aria-hidden='true'
            />
            <span>
              면접관이 이 내용을 보고 2부 질문을 만들어요.
              <br />
              지금은 건너뛸 수 있지만, 면접 예약 전까지{' '}
              경험·자기소개서·포트폴리오 중 하나 이상 등록해 주세요.
            </span>
          </p>
          <ResumeSection
            title='경험'
            count={`${resume.experiences.filter(hasExperienceInput).length}개`}
          >
            <p className={s.help}>
              프로젝트 · 인턴 · 동아리 활동 등을 하나씩 추가해요. 추가할수록
              아래로 늘어나요.
            </p>
            <ExperienceEntries
              {...actions}
              entries={resume.experiences}
              onChange={setExperiences}
            />
          </ResumeSection>
          <AnswerEntries
            onSaved={actions.onSaved}
            entries={resume.answers}
            onChange={setAnswers}
          />
          <ResumeSection
            title='포트폴리오 · 첨부파일'
            count={`${fileCount + pendingFiles} / ${resumeLimits.attachments}`}
          >
            <SignupPortfolioAttachments />
          </ResumeSection>
        </div>
        <aside className={s.sidebar} aria-label='이력서 작성 현황'>
          <div className={s.sideCard}>
            <div className={s.profile}>
              <Avatar imageUrl={`/images/signup/${avatar.avatar}Profile.png`} />
              {avatar.nickname}
            </div>
            <fieldset className={s.radios}>
              <legend>경력 구분</legend>
              {careers.map(({ id, label }) => (
                <Radio
                  key={id}
                  name='career'
                  value={id}
                  checked={resume.careerId === id}
                  onChange={() => setCareer(id)}
                >
                  {label}
                </Radio>
              ))}
            </fieldset>
          </div>
          <div className={s.sideCard}>
            <div className={s.qualityHeader}>
              예상 질문 퀄리티
              <strong>
                {score === 0 ? '낮음' : score < 3 ? '보통' : '좋음'}
              </strong>
            </div>
            <meter
              className={signup.visuallyHidden}
              aria-label='예상 질문 퀄리티'
              min={0}
              max={5}
              value={score}
            />
            <div className={s.meter} aria-hidden='true'>
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} data-on={n <= score} />
              ))}
            </div>
            <div className={s.meterLegend}>
              <span>공통 질문 위주</span>
              <span>내 경험 맞춤 질문</span>
            </div>
            <div className={s.hint}>
              <strong>자소서가 왜 필요하나요?</strong>경험과 자기소개를 채우면
              맞춤 질문이 준비돼요
            </div>
            {(hasCareer || score > 0) && (
              <ul className={s.checklist}>
                {checks.map(([name, detail, complete]) => (
                  <li key={name} data-complete={complete}>
                    {complete && (
                      <IconCheckmarkLine size={18} aria-hidden='true' />
                    )}
                    {name}
                    <small>{detail}</small>
                  </li>
                ))}
              </ul>
            )}
            {limitError && (
              <p className={s.error} role='alert'>
                {limitError}
              </p>
            )}
            <Button
              size='large'
              display='block'
              variant='outline'
              onClick={() => setConfirmation('skip')}
            >
              건너뛰기
            </Button>
            <Button
              variant='dark'
              size='large'
              display='block'
              disabled={!ready}
              onClick={() => setConfirmation('register')}
            >
              등록하고 시작하기
            </Button>
          </div>
        </aside>
      </div>
      <Dialog
        className={dialog}
        isOpen={!!remove && back.state === 'unblocked'}
        closedby='closerequest'
        onCancel={() => setRemove(null)}
      >
        <Dialog.Header>경험을 삭제할까요?</Dialog.Header>
        <Dialog.Description>
          {remove?.title
            ? `‘${remove.title}’ 경험을 이력서에서 삭제해요.`
            : '작성 중인 경험을 삭제해요.'}
          <br />
          삭제한 경험은 되돌릴 수 없어요.
        </Dialog.Description>
        <Dialog.Footer>
          <Button
            size='large'
            display='block'
            variant='secondary'
            onClick={() => setRemove(null)}
          >
            취소
          </Button>
          <Button
            size='large'
            display='block'
            variant='danger'
            onClick={() => {
              remove?.action();
              setRemove(null);
            }}
          >
            삭제하기
          </Button>
        </Dialog.Footer>
      </Dialog>
      <ResumeConfirmationDialog
        register={back.state !== 'blocked' && confirmation === 'register'}
        isOpen={confirmation !== null || back.state === 'blocked'}
        pending={pending}
        failed={registrationSync.isError || completion.isError}
        onClose={closeConfirmation}
        onConfirm={confirm}
      />
    </div>
  );
}
