import type { InterviewRole } from '@/types/interview/interview';
import type { Avatar } from '@/types/signup';

export type Participant = {
  id: string;
  nickname: string;
  role: InterviewRole;
  /** 가입 때 고른 아바타. 3D 대기실에서 캐릭터 모델을 고를 때 쓴다. */
  avatar: Avatar;
  isMe: boolean;
  /** 마이크 확인을 마쳤는지. 서버가 알려주지 않는 다른 참가자는 비워 두고 상태 배지를 띄우지 않는다. */
  isReady?: boolean;
  isReconnecting?: boolean;
};
