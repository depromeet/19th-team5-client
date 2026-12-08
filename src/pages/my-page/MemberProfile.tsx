import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  type Career,
  editProfile,
  getProfile,
  type Profile,
} from '@/apis/profileApi';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { signupProgressKey } from '@/hooks/signup/useSignupProgress';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { updateSignupProgress } from '@/stores/signup/signupStorage';
import { MemberDocuments, MemberPortfolios } from './MemberDocuments';
import * as styles from './MyPage.css';

const careers: Record<Career, string> = {
  UNDER_1Y: '신입',
  Y1_TO_3: '1–3년',
  OVER_3Y: '3년 이상',
};

export function MemberProfile() {
  const email = useAuthStore((state) => state.email);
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
  const [editing, setEditing] = useState(false);
  const save = useMutation(
    {
      mutationFn: editProfile,
      onSuccess: async (result) => {
        if (!email || useAuthStore.getState().email !== email) return;
        queryClient.setQueryData(key, result);
        setEditing(false);
        const avatar = result.avatarId === 1 ? 'boy' : 'girl';
        const progress = await updateSignupProgress(email, (current) =>
          current.pass
            ? {
                avatar: { avatar, nickname: result.nickname },
                pass: { ...current.pass, avatar, nickname: result.nickname },
              }
            : {},
        );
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
      <div className={styles.profile}>
        <Avatar
          className={styles.avatar}
          imageUrl={`/images/signup/${data.avatarId === 1 ? 'boy' : 'girl'}Profile.png`}
        />
        <div className={styles.stack}>
          <h2>{data.nickname}</h2>
          <p>
            {data.email} · {careers[data.careerLevel]}
          </p>
          <p>경고 · {data.warningCount}회</p>
          <Button
            variant='outline'
            onClick={() => {
              save.reset();
              setEditing(true);
            }}
          >
            내 정보 수정
          </Button>
        </div>
      </div>
      {editing && (
        <ProfileDialog
          profile={data}
          close={() => setEditing(false)}
          save={(input) => save.mutate(input)}
          pending={save.isPending}
          failed={save.isError}
        />
      )}
      <MemberDocuments email={email} kind='experiences' />
      <MemberDocuments email={email} kind='letters' />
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
      <Dialog.Header>내 정보 수정</Dialog.Header>
      <Dialog.Description>{profile.nickname}</Dialog.Description>
      <Dialog.Body>
        <fieldset className={styles.stack} disabled={pending}>
          <label>
            아바타
            <select
              className={styles.select}
              value={avatarId}
              onChange={(e) => setAvatar(Number(e.target.value))}
            >
              <option value={1}>남자 아바타</option>
              <option value={2}>여자 아바타</option>
            </select>
          </label>
          <label>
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
        </fieldset>
        {failed && <p role='alert'>저장하지 못했어요. 다시 시도해 주세요.</p>}
      </Dialog.Body>
      <Dialog.Footer>
        <Button disabled={pending} onClick={close}>
          취소
        </Button>
        <Button
          disabled={pending}
          onClick={() => save({ avatarId, careerLevel })}
        >
          저장하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
