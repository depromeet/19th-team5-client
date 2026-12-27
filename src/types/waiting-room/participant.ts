import type { InterviewRole } from '@/types/interview/interview';
import type { Avatar } from '@/types/signup';

export type Participant = {
  id: string;
  nickname: string;
  role: InterviewRole;
  /** 면접자는 본인 아바타, 면접관은 해당 예약에 배정된 아바타. */
  avatar: Avatar;
  isMe: boolean;
  /** 마이크 확인을 마쳤는지. 서버가 알려주지 않는 다른 참가자는 비워 두고 상태 배지를 띄우지 않는다. */
  isReady?: boolean;
  isReconnecting?: boolean;
};
