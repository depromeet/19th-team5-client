import { Avatar } from '@/components/common/Avatar';
import { Tag } from '@/components/common/Tag';
import { DocumentOverlay } from '@/components/interview/DocumentOverlay';
import { ResumePanel } from '@/components/interview/ResumePanel';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as styles from './MyResumeOverlay.css';

type MyResumeOverlayProps = {
  isOpen: boolean;
  isExample?: boolean;
  headerHeight?: number;
  resume: Candidate;
  remainingSeconds?: number;
  onClose: () => void;
};

/** 면접자가 대기실에서 보는 내 자소서. 면접관에게 공유된 서류를 읽기만 한다. */
export function MyResumeOverlay({
  isOpen,
  isExample = false,
  headerHeight,
  resume,
  remainingSeconds,
  onClose,
}: MyResumeOverlayProps) {
  return (
    <DocumentOverlay
      isOpen={isOpen}
      topOffset={headerHeight}
      background={isExample ? undefined : 'aurora'}
      title={isExample ? '예시 자기소개서' : '내 자소서'}
      remainingSeconds={remainingSeconds}
      onClose={onClose}
    >
      <ResumePanel
        className={styles.panel}
        candidate={resume}
        portrait={
          <Avatar
            className={styles.avatar}
            imageUrl={
              resume.avatar &&
              getCharacterPortrait('interviewee', resume.avatar)
            }
          />
        }
        variant='interviewee'
        badge={
          <Tag tone='gray'>
            {isExample ? '연습용' : '면접관에게 공유됨'} · 읽기 전용
          </Tag>
        }
      />
    </DocumentOverlay>
  );
}
