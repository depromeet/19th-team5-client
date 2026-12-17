import type { ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { PassCard } from '@/components/common/PassCard';
import * as resume from '@/pages/signup/resume/ResumeEditorPage.css';
import type { IssuedPass, SignupOptions } from '@/types/signup';
import * as styles from '../MyPage.css';
export function ProfileHeader({
  pass,
  options,
  pending,
  edit,
  children,
}: {
  pass: IssuedPass;
  options: SignupOptions;
  pending: boolean;
  edit: () => void;
  children: ReactNode;
}) {
  const level = options.passLevels.find(
    ({ level }) => level === pass.progress.level,
  );
  const nextLevel = options.passLevels.find(
    ({ level }) => level === pass.progress.level + 1,
  );

  return (
    <div className={styles.profile}>
      {' '}
      <PassCard
        data={{
          kind: 'visitor',
          size: 'S',
          name: pass.nickname,
          portraitUrl: `/images/signup/${pass.avatar}Portrait.png`,
          issuedAt: pass.issuedAt,
          interviews: pass.progress.interviewCount,
          levelLabel: `Lv.${pass.progress.level} ${level?.label ?? ''}`.trim(),
        }}
      />
      <div className={styles.stack}>
        <div className={styles.row}>
          <h2>{pass.nickname}</h2>
          <Button variant='outline' disabled={pending} onClick={edit}>
            내 정보 수정
          </Button>
        </div>
        {children}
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
              className={resume.progress}
              aria-label='면접 레벨 진행도'
              value={pass.progress.interviewCount}
              max={nextLevel.minInterviews}
            />
          )}
          <p>면접 횟수 {pass.progress.interviewCount}회</p>
        </div>
      </div>
    </div>
  );
}
export function PasswordChange() {
  // FIXME: 로그인한 회원의 비밀번호 변경 API와 후속 화면이 없어 연결 전까지 비활성화해요.
  return (
    <Button disabled variant='secondary'>
      비밀번호 변경
    </Button>
  );
}
