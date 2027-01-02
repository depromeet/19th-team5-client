import { useMutation, useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { saveMemberProgress } from '@/apis/memberApi';
import {
  type Career,
  editProfile,
  getProfile,
  type Profile,
} from '@/apis/profileApi';
import { ReadError } from '@/components/common/ReadError';
import { Toast } from '@/components/common/Toast';
import { signupProgressKey } from '@/hooks/signup/useSignupProgress';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { ProfileDialog, ProfileHeader } from './components/ProfileHeader';
import {
  MemberExperiences,
  MemberLetter,
  MemberPortfolios,
  useMemberExperiences,
  useMemberLetter,
  useMemberPortfolios,
} from './MemberDocuments';
import * as profileStyles from './MemberProfile.css';
import * as styles from './MyPage.css';

const careers: Record<Career, string> = {
  UNDER_1Y: '신입',
  Y1_TO_3: '1–3년',
  OVER_3Y: '3년 이상',
};

export function MemberProfile({ children }: { children: ReactNode }) {
  const email = useAuthStore((state) => state.email);
  const key = ['my-page', email, 'profile'];
  const profile = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => getProfile(signal),
      enabled: !!email,
    },
    queryClient,
  );
  const letters = useMemberLetter(email ?? '');
  const experiences = useMemberExperiences(email ?? '');
  const portfolios = useMemberPortfolios(email ?? '');
  const [notice, setNotice] = useState<{ message: string }>();
  function showNotice(message: string) {
    setNotice({ message });
  }
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(undefined), 2500);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  const [editing, setEditing] = useState(false);
  const save = useMutation(
    {
      mutationFn: editProfile,
      onSuccess: async (result) => {
        if (!email || useAuthStore.getState().email !== email) return;
        queryClient.setQueryData(key, result);
        setEditing(false);
        showNotice('저장했어요.');
        const progress = await saveMemberProgress(result);
        if (useAuthStore.getState().email === email)
          queryClient.setQueryData(signupProgressKey(email), progress);
      },
    },
    queryClient,
  );
  const failures = failedReads(
    profile,
    letters.list,
    experiences.list,
    portfolios.files,
  );
  if (failures.length) return <ReadError queries={failures} />;
  if (
    !email ||
    !profile.data ||
    letters.list.isPending ||
    experiences.list.isPending ||
    portfolios.files.isPending
  )
    return <p role='status'>내 정보를 불러오는 중이에요.</p>;
  const data = profile.data;
  return (
    <div key={email}>
      <section className={profileStyles.panel}>
        <h1>내 정보</h1>
        {notice && (
          <Toast role='status' showsCheck className={profileStyles.toast}>
            {notice.message}
          </Toast>
        )}
        <ProfileHeader
          avatar={data.avatarId === 1 ? 'boy' : 'girl'}
          nickname={data.nickname}
          email={data.email}
          pending={save.isPending}
          edit={() => {
            save.reset();
            setEditing(true);
          }}
        >
          {data.careerLevel && (
            <p>
              <span>경력 구분</span>
              <strong>{careers[data.careerLevel]}</strong>
            </p>
          )}
          {data.intervieweeCount != null && data.interviewerCount != null && (
            <p>
              <span>면접 참여</span>
              <strong>
                면접자 {data.intervieweeCount}회 · 면접관{' '}
                {data.interviewerCount}회
              </strong>
            </p>
          )}
          {data.warningCount > 0 && <p>경고 · {data.warningCount}회</p>}
        </ProfileHeader>
        <section className={styles.stack}>
          <h2>가장 많이 받은 키워드</h2>
          <p className={styles.muted}>표시할 키워드가 없어요.</p>
        </section>
        {editing && (
          <MemberDialog
            profile={data}
            close={() => setEditing(false)}
            save={(input) => save.mutate(input)}
            pending={save.isPending}
            failed={save.isError}
          />
        )}
        <MemberExperiences onSaved={showNotice} query={experiences} />
        <MemberLetter onSaved={showNotice} query={letters} />
        <MemberPortfolios query={portfolios} />
      </section>
      {children}
    </div>
  );
}

function MemberDialog({
  profile,
  close,
  save,
  pending,
  failed,
}: {
  profile: Profile;
  close: () => void;
  save: (input: Pick<Profile, 'avatarId' | 'careerLevel'>) => void;
  pending: boolean;
  failed: boolean;
}) {
  const [avatarId, setAvatar] = useState(profile.avatarId);
  const [careerLevel, setCareer] = useState(profile.careerLevel);
  return (
    <ProfileDialog
      avatar={avatarId === 1 ? 'boy' : 'girl'}
      nickname={profile.nickname}
      pending={pending}
      close={close}
      error={failed ? '저장하지 못했어요. 다시 시도해 주세요.' : ''}
      save={() => save({ avatarId, careerLevel })}
      avatarSelect={
        <select
          aria-label='아바타'
          value={avatarId}
          onChange={(e) => setAvatar(e.target.value === '2' ? 2 : 1)}
        >
          <option value={1}>남자 아바타</option>
          <option value={2}>여자 아바타</option>
        </select>
      }
    >
      <select
        id='profile-career'
        className={styles.select}
        value={careerLevel ?? ''}
        onChange={(e) => {
          const value = e.target.value;
          if (
            value === 'UNDER_1Y' ||
            value === 'Y1_TO_3' ||
            value === 'OVER_3Y'
          )
            setCareer(value);
        }}
      >
        {!profile.careerLevel && <option value=''>미설정</option>}
        {Object.entries(careers).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </ProfileDialog>
  );
}
