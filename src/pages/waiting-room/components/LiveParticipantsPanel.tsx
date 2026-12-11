import {
  IconMicrophoneFill,
  IconMicrophoneSlashFill,
} from '@karrotmarket/react-monochrome-icon';
import { useId } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { Participant } from '@/types/waiting-room/participant';
import * as styles from './LiveParticipantsPanel.css';

export type LiveParticipant = Pick<
  Participant,
  'id' | 'nickname' | 'role' | 'avatar' | 'isMe'
> & {
  isReconnecting: boolean;
  /**
   * 마이크가 꺼졌는지. 나는 음성에 참여하지 않았거나 음소거하면 꺼진 것이다.
   * 다른 사람은 음소거 상태를 알려 오기 전까지 알 수 없으므로 null이고, 그동안은 마이크 아이콘을 숨긴다.
   */
  isMuted: boolean | null;
};

type LiveParticipantsPanelProps = {
  participants: readonly LiveParticipant[];
  /** 면접실 정원(면접자와 면접관 자리 수) */
  capacity: number;
  className?: string;
};

/**
 * 참가자 얼굴. Figma(면접자 UT 수정안)처럼 면접관은 면접관 캐릭터 얼굴로, 면접자는 고른 아바타 얼굴로 보여준다.
 * 면접관 캐릭터 얼굴은 예약의 역할 선택 화면에서 면접관을 나타내는 이미지와 같다.
 */
function portraitUrl({
  role,
  avatar,
}: Pick<LiveParticipant, 'role' | 'avatar'>) {
  return role === 'interviewer'
    ? '/images/kimDaeriProfile.png'
    : `/images/signup/${avatar}Profile.png`;
}

/** 면접자 면접방 왼쪽 위 참가자 목록. 아바타, 닉네임, 역할과 마이크 켜짐·꺼짐을 보여준다. */
export function LiveParticipantsPanel({
  participants,
  capacity,
  className,
}: LiveParticipantsPanelProps) {
  const titleId = useId();
  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          참가자
        </h2>
        <span className={styles.count}>
          {participants.length} / {capacity}
        </span>
      </div>
      <ul className={styles.list}>
        {participants.map(
          ({ id, nickname, role, avatar, isMe, isReconnecting, isMuted }) => {
            const MicIcon =
              isMuted === null
                ? null
                : isMuted
                  ? IconMicrophoneSlashFill
                  : IconMicrophoneFill;
            return (
              <li key={id} className={styles.participant}>
                <Avatar
                  className={styles.avatar}
                  imageUrl={portraitUrl({ role, avatar })}
                />
                <span className={styles.text}>
                  <span className={styles.name}>
                    {isMe ? `${nickname} (나)` : nickname}
                  </span>
                  <span className={styles.role}>
                    {roleLabels[role]}
                    {isReconnecting && ' · 재접속 중'}
                  </span>
                </span>
                {MicIcon && (
                  <MicIcon
                    className={styles.mic}
                    size={20}
                    role='img'
                    aria-label={isMuted ? '마이크 꺼짐' : '마이크 켜짐'}
                  />
                )}
              </li>
            );
          },
        )}
      </ul>
    </section>
  );
}
