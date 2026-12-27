import { Avatar } from '@/components/common/Avatar';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import type { Candidate } from '@/types/question-sheet/candidate';
import * as styles from './CandidateAvatar.css';

/** 서류와 면접자 전환 버튼에서 같은 사진을 사용한다. */
export function CandidateAvatar({ avatar }: Pick<Candidate, 'avatar'>) {
  return (
    <Avatar
      className={styles.avatar}
      imageUrl={avatar && getCharacterPortrait('interviewee', avatar)}
    />
  );
}
