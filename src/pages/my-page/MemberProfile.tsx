import {
  IconPencilLine,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { saveMemberProgress } from '@/apis/memberApi';
import {
  type Career,
  editProfile,
  getProfile,
  type Profile,
} from '@/apis/profileApi';
import { signupApi } from '@/apis/signupApi';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Toast } from '@/components/common/Toast';
import {
  signupProgressKey,
  useSignupProgress,
} from '@/hooks/signup/useSignupProgress';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { PasswordChange, ProfileHeader } from './components/ProfileHeader';
import { MemberDocuments, MemberPortfolios } from './MemberDocuments';
import * as profileStyles from './MemberProfile.css';
import * as styles from './MyPage.css';

const careers: Record<Career, string> = {
  UNDER_1Y: '신입',
  Y1_TO_3: '1–3년',
  OVER_3Y: '3년 이상',
};

export function MemberProfile() {
  const email = useAuthStore((state) => state.email);
  const progress = useSignupProgress(email);
  const options = useQuery(
    { queryKey: ['signup', 'options'], queryFn: signupApi.getOptions },
    queryClient,
  );
  const key = ['my-page', email, 'profile'];
  const profile = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => getProfile(signal),
      enabled: !!email,
      retry: false,
    },
    queryClient,
  );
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
  if (!email || profile.isPending)
    return <p role='status'>내 정보를 불러오는 중이에요.</p>;
  if (profile.isError)
    return (
      <div role='alert'>
        내 정보를 불러오지 못했어요.{' '}
        <Button onClick={() => void profile.refetch()}>다시 시도</Button>
      </div>
    );
  const data = profile.data;
  return (
    <section className={styles.panel}>
      <h1>내 정보</h1>
      {notice && (
        <Toast role='status' showsCheck className={profileStyles.toast}>
          {notice.message}
        </Toast>
      )}
      {options.data && (
        <ProfileHeader
          pass={{
            avatar: data.avatarId === 1 ? 'boy' : 'girl',
            nickname: data.nickname,
            issuedAt: Date.parse(data.createdAt),
            progress:
              progress.data?.pass?.progress ?? options.data.initialPassProgress,
          }}
          options={options.data}
          pending={save.isPending}
          edit={() => {
            save.reset();
            setEditing(true);
          }}
        >
          <p>
            {data.email} · {careers[data.careerLevel]}
          </p>
          {data.warningCount > 0 && <p>경고 · {data.warningCount}회</p>}
        </ProfileHeader>
      )}
      <h2>가장 많이 받은 키워드</h2>
      {editing && (
        <ProfileDialog
          profile={data}
          close={() => setEditing(false)}
          save={(input) => save.mutate(input)}
          pending={save.isPending}
          failed={save.isError}
        />
      )}
      <MemberDocuments onSaved={showNotice} email={email} kind='experiences' />
      <MemberDocuments onSaved={showNotice} email={email} kind='letters' />
      <MemberPortfolios email={email} />
    </section>
  );
}

function ProfileDialog({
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
    <Dialog isOpen closedby='closerequest' onCancel={() => !pending && close()}>
      <Dialog.Header className={styles.row}>
        내 정보 수정
        <Button
          variant='ghost'
          size='small'
          aria-label='닫기'
          disabled={pending}
          onClick={close}
        >
          <IconXmarkLine size={20} aria-hidden />
        </Button>
      </Dialog.Header>
      <Dialog.Description>
        면접관과 면접자에게 보이는 정보예요.
      </Dialog.Description>
      <Dialog.Body>
        <fieldset className={styles.fields} disabled={pending}>
          <div className={profileStyles.portrait}>
            <div className={profileStyles.frame}>
              <Avatar
                className={styles.avatar}
                imageUrl={`/images/signup/${avatarId === 1 ? 'boy' : 'girl'}Profile.png`}
              />
              <label className={profileStyles.edit}>
                <IconPencilLine size={18} aria-hidden />
                <select
                  aria-label='아바타'
                  className={profileStyles.avatarSelect}
                  value={avatarId}
                  onChange={(e) => setAvatar(e.target.value === '2' ? 2 : 1)}
                >
                  <option value={1}>남자 아바타</option>
                  <option value={2}>여자 아바타</option>
                </select>
              </label>
            </div>
            <strong>{profile.nickname}</strong>
          </div>
          <label className={styles.stack}>
            경력
            <select
              className={styles.select}
              value={careerLevel}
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
              {Object.entries(careers).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <PasswordChange />
        </fieldset>
        {failed && <p role='alert'>저장하지 못했어요. 다시 시도해 주세요.</p>}
      </Dialog.Body>
      <Dialog.Footer>
        <Button
          disabled={pending}
          variant='dark'
          display='block'
          onClick={() => save({ avatarId, careerLevel })}
        >
          저장하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
