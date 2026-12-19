import {
  IconChevronDownLine,
  IconChevronRightLine,
  IconPencilLine,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import type { Avatar as AvatarChoice } from '@/types/signup';
import * as profileStyles from '../MemberProfile.css';
import * as styles from '../MyPage.css';
export function ProfileHeader({
  avatar,
  nickname,
  email,
  pending,
  edit,
  children,
}: {
  avatar: string;
  nickname: string;
  email: string;
  pending: boolean;
  edit: () => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.profile}>
      <img
        className={styles.portrait}
        src={`/images/signup/${avatar}Portrait.png`}
        alt=''
      />
      <div className={styles.stack}>
        <div className={styles.row}>
          <div>
            <h2>{nickname}</h2>
            <p className={styles.muted}>{email}</p>
          </div>
          <Button variant='outline' disabled={pending} onClick={edit}>
            내 정보 수정
          </Button>
        </div>
        <div className={styles.facts}>{children}</div>
      </div>
    </div>
  );
}

export function ProfileDialog({
  avatar,
  nickname,
  avatarSelect,
  pending,
  error,
  close,
  save,
  children,
}: {
  avatar: AvatarChoice;
  nickname: string;
  avatarSelect: ReactNode;
  pending: boolean;
  error: string;
  close: () => void;
  save: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      className={profileStyles.dialog}
      isOpen
      closedby='closerequest'
      onCancel={() => !pending && close()}
    >
      <Dialog.Header>
        내 정보 수정
        <Button
          className={profileStyles.close}
          variant='ghost'
          size='small'
          aria-label='닫기'
          disabled={pending}
          onClick={close}
        >
          <IconXmarkLine size={24} aria-hidden />
        </Button>
      </Dialog.Header>
      <Dialog.Description>
        면접관과 면접자에게 보이는 정보예요
      </Dialog.Description>
      <Dialog.Body className={profileStyles.body}>
        <fieldset className={styles.fields} disabled={pending}>
          <div className={profileStyles.portrait}>
            <div className={profileStyles.frame}>
              <Avatar
                className={profileStyles.avatar}
                imageUrl={`/images/signup/${avatar}Portrait.png`}
              />
              <div className={profileStyles.edit}>
                <IconPencilLine size={16} aria-hidden />
                {avatarSelect}
              </div>
            </div>
            <strong>{nickname}</strong>
          </div>
          <label htmlFor='profile-career' className={profileStyles.career}>
            <span>경력</span>
            {children}
            <IconChevronDownLine size={24} aria-hidden />
          </label>
          <Button
            disabled
            aria-label='비밀번호 변경'
            className={profileStyles.password}
            variant='secondary'
          >
            <span>
              비밀번호 변경
              <small>계정 보안을 위해 주기적으로 바꿔 주세요</small>
            </span>
            <IconChevronRightLine size={16} aria-hidden />
          </Button>
        </fieldset>
        {error && (
          <p role='alert' className={styles.error}>
            {error}
          </p>
        )}
      </Dialog.Body>
      <Dialog.Footer>
        <Button
          disabled={pending}
          variant='dark'
          size='large'
          display='block'
          onClick={save}
        >
          저장하기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
